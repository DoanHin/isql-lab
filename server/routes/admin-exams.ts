import { db } from '../db.js';
import { route, HttpError, int, num, str, uuid, isUuid } from '../http.js';
import { xlsxResponse } from '../excel.js';
import { logActivity, round } from '../util.js';
import { MAX_STEPS, stepsOf } from '../../src/lib/penalty.js';
import { checkFeasibility, countOf, examPhase, finalizeAttempt, gradeAttempt, normalizeMatrix, recomputeFinal, releaseExam, ruleFor, sweepExpired, PHASE_LABEL, SLOT_LABEL } from '../exam/engine.js';
import { fmt } from './admin.js';

const KINDS = ['regular', 'midterm', 'final', 'mock', 'practical'];
const SUBMIT_LABEL: Record<string, string> = { manual: 'Tự nộp', timeout: 'Hết giờ', violation: 'Khóa do vi phạm', teacher: 'Giáo viên thu bài' };
const ATT_STATUS: Record<string, string> = { in_progress: 'Đang làm', submitted: 'Đã nộp', locked: 'Bị khóa (vi phạm)' };

/** Giờ mở/đóng riêng của từng lớp: { [classId]: { open_at, close_at } }; để trống = dùng giờ chung. */
function parseClassTimes(v: any) {
  const out = new Map<number, { open_at: Date | null; close_at: Date | null }>();
  if (!v || typeof v !== 'object') return out;
  for (const [k, t] of Object.entries<any>(v)) {
    const id = Number(k); if (!Number.isInteger(id) || id <= 0 || !t) continue;
    const o = t.open_at ? new Date(t.open_at) : null, c = t.close_at ? new Date(t.close_at) : null;
    if ((o && isNaN(+o)) || (c && isNaN(+c))) throw new HttpError(400, 'Giờ mở/đóng của lớp không hợp lệ.');
    if (o && c && c <= o) throw new HttpError(400, 'Giờ đóng đề của mỗi lớp phải sau giờ mở đề.');
    if (o || c) out.set(id, { open_at: o, close_at: c });
  }
  return out;
}
async function saveClasses(tx: any, examId: string, classIds: number[], times: Map<number, { open_at: Date | null; close_at: Date | null }>) {
  await tx`delete from exam_classes where exam_id = ${examId}`;
  for (const c of classIds) { const t = times.get(c); await tx`insert into exam_classes(exam_id, class_id, open_at, close_at) values (${examId}, ${c}, ${t?.open_at ?? null}, ${t?.close_at ?? null})`; }
}

function parseExam(b: any) {
  const openAt = b.open_at ? new Date(b.open_at) : null;
  const closeAt = b.close_at ? new Date(b.close_at) : null;
  if (openAt && isNaN(+openAt)) throw new HttpError(400, 'Thời gian mở đề không hợp lệ.');
  if (closeAt && isNaN(+closeAt)) throw new HttpError(400, 'Thời gian đóng đề không hợp lệ.');
  if (openAt && closeAt && closeAt <= openAt) throw new HttpError(400, 'Thời gian đóng đề phải sau thời gian mở đề.');
  const c = b.config || {};
  return {
    exam: {
      title: str(b.title, 'Tên bài kiểm tra', { min: 3, max: 200 }), description: str(b.description, 'Mô tả', { optional: true, max: 5000 }),
      kind: KINDS.includes(b.kind) ? b.kind : 'regular', open_at: openAt, close_at: closeAt,
      duration_minutes: int(b.duration_minutes, 'Thời gian làm bài', { min: 1, max: 600, def: 45 }),
      access_code: str(b.access_code, 'Mã truy cập', { optional: true, max: 40 }) || null,
      max_attempts: int(b.max_attempts, 'Số lần dự thi', { min: 1, max: 20, def: 1 }),
      total_points: num(b.total_points, 'Tổng điểm', { min: 0.5, max: 1000, def: 10 }),
    },
    classIds: (Array.isArray(b.class_ids) ? b.class_ids : []).map(Number).filter((x: number) => Number.isInteger(x) && x > 0),
    classTimes: parseClassTimes(b.class_times),
    cfg: {
      matrix: normalizeMatrix(c.matrix),
      mcq_points: num(c.mcq_points, 'Điểm trắc nghiệm', { min: 0, max: 1000, def: 0 }), tf_points: num(c.tf_points, 'Điểm đúng/sai', { min: 0, max: 1000, def: 0 }), sql_points: num(c.sql_points, 'Điểm SQL', { min: 0, max: 1000, def: 0 }),
      tf_scoring: c.tf_scoring === 'per_statement' ? 'per_statement' : 'ladder', sql_scoring: c.sql_scoring === 'all_tests' ? 'all_tests' : 'proportional',
      shuffle_questions: c.shuffle_questions !== false, shuffle_options: c.shuffle_options !== false, proctoring_enabled: c.proctoring_enabled !== false,
      ...parsePenalty(c),
      show_score_after_submit: !!c.show_score_after_submit, show_answers_after_publish: c.show_answers_after_publish !== false,
      allowed_database_set_ids: (Array.isArray(c.allowed_database_set_ids) ? c.allowed_database_set_ids : []).map(Number).filter((x: number) => Number.isInteger(x) && x > 0),
    },
  };
}

/** Mức trừ từng lần rời trang; lần cuối là lần khóa bài nên cũng là lock_penalty. Không gửi lên = cách tính cũ. */
function parsePenalty(c: any): { lock_penalty: number; penalty_steps: number[] | null } {
  if (c.penalty_steps == null) return { lock_penalty: num(c.lock_penalty, 'Mức trừ khi khóa bài', { min: 0, max: 1, def: 0.5 }), penalty_steps: null };
  if (!Array.isArray(c.penalty_steps) || !c.penalty_steps.length || c.penalty_steps.length > MAX_STEPS) throw new HttpError(400, `Số lần vi phạm thì khóa bài phải từ 1 đến ${MAX_STEPS}.`);
  const steps: number[] = c.penalty_steps.map((v: unknown, i: number) => num(v, `Mức trừ lần ${i + 1}`, { min: 0, max: 1 }));
  if (steps.some((v, i) => i > 0 && v < steps[i - 1])) throw new HttpError(400, 'Mức trừ của lần sau không được thấp hơn lần trước.');
  return { lock_penalty: steps[steps.length - 1], penalty_steps: steps };
}

/** Khung giờ tổng của đề = từ giờ mở sớm nhất đến giờ đóng muộn nhất trong các lớp. */
function windowOf(e: any, cls: any[]) {
  if (!cls.length) return e;
  const opens = cls.map((c) => c.open_at || e.open_at), closes = cls.map((c) => c.close_at || e.close_at);
  return { ...e, open_at: opens.some((x) => !x) ? null : new Date(Math.min(...opens.map((x) => +new Date(x)))), close_at: closes.some((x) => !x) ? null : new Date(Math.max(...closes.map((x) => +new Date(x)))) };
}

async function loadExam(id: string) {
  const [e] = await db()`select e.*, row_to_json(c) as config from exams e join exam_configs c on c.exam_id = e.id where e.id = ${id}`;
  if (!e) throw new HttpError(404, 'Không tìm thấy bài kiểm tra.');
  const cls = await db()`select class_id, open_at, close_at from exam_classes where exam_id = ${id}`;
  e.class_ids = cls.map((r) => r.class_id);
  e.class_times = Object.fromEntries(cls.filter((r) => r.open_at || r.close_at).map((r) => [r.class_id, { open_at: r.open_at, close_at: r.close_at }]));
  [{ n: e.attempt_count }] = await db()`select count(*)::int as n from exam_attempts where exam_id = ${id}`;
  e.phase = examPhase(windowOf(e, cls)); e.phase_label = PHASE_LABEL[e.phase];
  return e;
}

route('GET', '/admin/exams', 'admin', async () => {
  const rows = await db()`select e.id, e.title, e.kind, e.status, e.results_published, e.duration_minutes, e.total_points, e.created_at,
      coalesce((select min(coalesce(ec.open_at, e.open_at)) from exam_classes ec where ec.exam_id = e.id), e.open_at) as open_at,
      coalesce((select max(coalesce(ec.close_at, e.close_at)) from exam_classes ec where ec.exam_id = e.id), e.close_at) as close_at,
      (select count(*)::int from exam_classes ec where ec.exam_id = e.id and (ec.open_at is not null or ec.close_at is not null)) as custom_classes,
      (select string_agg(c.name, ', ' order by c.name) from exam_classes ec join classes c on c.id = ec.class_id where ec.exam_id = e.id) as classes,
      (select count(*)::int from exam_attempts a where a.exam_id = e.id) as attempts,
      (select count(*)::int from exam_attempts a where a.exam_id = e.id and a.status = 'in_progress') as in_progress
    from exams e order by e.created_at desc`;
  return rows.map((r) => ({ ...r, phase: examPhase(r), phase_label: PHASE_LABEL[examPhase(r)] }));
});

route('GET', '/admin/exams/:id', 'admin', async (ctx) => loadExam(uuid(ctx.params.id)));

route('POST', '/admin/exams', 'admin', async (ctx) => {
  const p = parseExam(ctx.body || {});
  const id = await db().begin(async (tx) => {
    const [e] = await tx`insert into exams ${tx({ ...p.exam, created_by: ctx.user!.id })} returning id`;
    await tx`insert into exam_configs ${tx({ exam_id: e.id, ...p.cfg, matrix: tx.json(p.cfg.matrix as any), penalty_steps: p.cfg.penalty_steps && tx.json(p.cfg.penalty_steps) } as any)}`;
    await saveClasses(tx, e.id, p.classIds, p.classTimes);
    return e.id;
  });
  await logActivity(ctx, 'exam.create', p.exam.title);
  return { id };
});

route('PUT', '/admin/exams/:id', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const cur = await loadExam(id);
  const p = parseExam(ctx.body || {});
  await db().begin(async (tx) => {
    if (cur.status === 'draft') {
      await tx`update exams set ${tx(p.exam as any)}, updated_at = now() where id = ${id}`;
      await tx`update exam_configs set ${tx({ ...p.cfg, matrix: tx.json(p.cfg.matrix as any), penalty_steps: p.cfg.penalty_steps && tx.json(p.cfg.penalty_steps) } as any)} where exam_id = ${id}`;
    } else {
      // Đề đã phát hành: chỉ cho sửa thông tin không làm thay đổi đề đã sinh
      const { title, description, open_at, close_at, access_code, max_attempts } = p.exam;
      await tx`update exams set title = ${title}, description = ${description}, open_at = ${open_at}, close_at = ${close_at}, access_code = ${access_code}, max_attempts = ${max_attempts}, updated_at = now() where id = ${id}`;
      await tx`update exam_configs set proctoring_enabled = ${p.cfg.proctoring_enabled}, show_score_after_submit = ${p.cfg.show_score_after_submit}, show_answers_after_publish = ${p.cfg.show_answers_after_publish} where exam_id = ${id}`;
      // Mức xử lí vi phạm chỉ đổi được khi chưa có học sinh nào vào làm, để cả lớp chung một quy định.
      if (p.cfg.penalty_steps && !cur.attempt_count) await tx`update exam_configs set penalty_steps = ${tx.json(p.cfg.penalty_steps)}, lock_penalty = ${p.cfg.lock_penalty} where exam_id = ${id}`;
    }
    await saveClasses(tx, id, p.classIds, p.classTimes);
  });
  await logActivity(ctx, 'exam.update', p.exam.title, { released: cur.status !== 'draft' });
  return { ok: true, limited: cur.status !== 'draft' };
});

route('DELETE', '/admin/exams/:id', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const e = await loadExam(id);
  const [{ n }] = await db()`select count(*)::int as n from exam_attempts where exam_id = ${id}`;
  if (n && ctx.query.get('force') !== '1') throw new HttpError(409, `Đã có ${n} lượt làm bài. Xóa bài kiểm tra sẽ xóa toàn bộ kết quả.`);
  await db()`delete from exams where id = ${id}`;
  await logActivity(ctx, 'exam.delete', e.title, { attempts: n });
  return { ok: true };
});

route('POST', '/admin/exams/:id/duplicate', 'admin', async (ctx) => {
  const e = await loadExam(uuid(ctx.params.id));
  const c = e.config;
  const id = await db().begin(async (tx) => {
    const [n] = await tx`insert into exams(title, description, kind, duration_minutes, access_code, max_attempts, total_points, created_by)
      values (${e.title + ' (bản sao)'}, ${e.description}, ${e.kind}, ${e.duration_minutes}, ${e.access_code}, ${e.max_attempts}, ${e.total_points}, ${ctx.user!.id}) returning id`;
    await tx`insert into exam_configs(exam_id, matrix, mcq_points, tf_points, sql_points, tf_scoring, sql_scoring, shuffle_questions, shuffle_options, proctoring_enabled, lock_penalty, penalty_steps, show_score_after_submit, show_answers_after_publish, allowed_database_set_ids)
      values (${n.id}, ${tx.json(c.matrix)}, ${c.mcq_points}, ${c.tf_points}, ${c.sql_points}, ${c.tf_scoring}, ${c.sql_scoring}, ${c.shuffle_questions}, ${c.shuffle_options}, ${c.proctoring_enabled}, ${c.lock_penalty}, ${c.penalty_steps ? tx.json(c.penalty_steps) : null}, ${c.show_score_after_submit}, ${c.show_answers_after_publish}, ${c.allowed_database_set_ids})`;
    for (const cid of e.class_ids) await tx`insert into exam_classes(exam_id, class_id) values (${n.id}, ${cid})`; // bản sao không chép giờ riêng
    return n.id;
  });
  await logActivity(ctx, 'exam.duplicate', e.title);
  return { id };
});

route('POST', '/admin/exams/:id/check', 'admin', async (ctx) => {
  const e = await loadExam(uuid(ctx.params.id));
  const c = e.config;
  return checkFeasibility({ matrix: normalizeMatrix(c.matrix), allowed_database_set_ids: c.allowed_database_set_ids, mcq_points: Number(c.mcq_points), tf_points: Number(c.tf_points), sql_points: Number(c.sql_points) }, Number(e.total_points));
});

route('POST', '/admin/exams/check-config', 'admin', async (ctx) => {
  const b = ctx.body || {};
  const p = parseExam({ ...b, title: String(b.title || '').trim().length >= 3 ? b.title : 'kiểm tra' });
  return checkFeasibility(p.cfg, p.exam.total_points);
});

route('POST', '/admin/exams/:id/release', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const feas = await releaseExam(id);
  const e = await loadExam(id);
  await logActivity(ctx, 'exam.release', e.title);
  return { ok: true, feasibility: feas };
});

route('POST', '/admin/exams/:id/unrelease', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const [{ n }] = await db()`select count(*)::int as n from exam_attempts where exam_id = ${id}`;
  if (n) throw new HttpError(409, 'Đã có học sinh làm bài, không thể thu hồi về bản nháp. Hãy tạo bản sao để chỉnh sửa.');
  await db()`update exams set status = 'draft', released_at = null, results_published = false where id = ${id}`;
  await db()`delete from exam_pool_items where exam_id = ${id}`;
  await db()`delete from exam_db_snapshots where exam_id = ${id}`;
  await logActivity(ctx, 'exam.unrelease', id);
  return { ok: true };
});

route('POST', '/admin/exams/:id/publish', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const e = await loadExam(id);
  if (e.status !== 'released') throw new HttpError(400, 'Bài kiểm tra chưa phát hành.');
  const pub = ctx.body?.published !== false;
  if (pub) await sweepExpired(id);
  await db()`update exams set results_published = ${pub}, updated_at = now() where id = ${id}`;
  await logActivity(ctx, pub ? 'exam.publish_results' : 'exam.unpublish_results', e.title);
  return { ok: true };
});

// ---------- giám sát phòng thi ----------
route('GET', '/admin/exams/:id/monitor', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  await sweepExpired(id);
  const e = await loadExam(id);
  const attempts = await db()`select a.id, a.user_id, a.attempt_no, a.variant_code, a.status, a.started_at, a.deadline_at, a.submitted_at, a.submit_type, a.violation_count, a.penalty_rate,
      a.final_score, a.raw_score, a.last_seen_at, p.full_name, p.seq_no, c.name as class_name, u.username,
      (select count(*)::int from attempt_questions aq where aq.attempt_id = a.id) as total_q,
      (select count(*)::int from student_answers sa where sa.attempt_id = a.id and sa.answer is not null) + (select count(*)::int from sql_submissions ss where ss.attempt_id = a.id and length(trim(ss.sql)) > 0) as answered_q,
      (select max(v.left_at) from exam_violations v where v.attempt_id = a.id) as last_violation_at,
      (select bool_or(v.returned_at is null) from exam_violations v where v.attempt_id = a.id and not v.voided) as away
    from exam_attempts a join users u on u.id = a.user_id left join student_profiles p on p.user_id = a.user_id left join classes c on c.id = p.class_id
    where a.exam_id = ${id} order by c.name, p.seq_no, a.attempt_no`;
  const notStarted = e.class_ids.length ? await db()`select u.id, p.full_name, p.seq_no, c.name as class_name from users u join student_profiles p on p.user_id = u.id join classes c on c.id = p.class_id
    where u.role = 'student' and u.status = 'approved' and p.class_id = any(${e.class_ids}) and not exists (select 1 from exam_attempts a where a.exam_id = ${id} and a.user_id = u.id) order by c.name, p.seq_no` : [];
  const violations = await db()`select v.*, p.full_name, c.name as class_name, p.seq_no from exam_violations v left join student_profiles p on p.user_id = v.user_id left join classes c on c.id = p.class_id
    where v.exam_id = ${id} order by v.left_at desc limit 300`;
  return { exam: e, attempts, notStarted, violations, server_now: new Date().toISOString() };
});

route('GET', '/admin/attempts/:id', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const [a] = await db()`select a.*, e.title, e.total_points, p.full_name, p.seq_no, c.name as class_name, u.username from exam_attempts a join exams e on e.id = a.exam_id join users u on u.id = a.user_id
    left join student_profiles p on p.user_id = a.user_id left join classes c on c.id = p.class_id where a.id = ${id}`;
  if (!a) throw new HttpError(404, 'Không tìm thấy lượt thi.');
  const items = await db()`select aq.id, aq.section, aq.position, aq.points, aq.display, aq.snapshot, sa.answer, sa.flagged, ss.sql, ss.run_count, g.score, g.is_correct, g.detail
    from attempt_questions aq left join student_answers sa on sa.attempt_question_id = aq.id left join sql_submissions ss on ss.attempt_question_id = aq.id left join grading_results g on g.attempt_question_id = aq.id
    where aq.attempt_id = ${id} order by case aq.section when 'mcq' then 1 when 'tf' then 2 else 3 end, aq.position`;
  const violations = await db()`select * from exam_violations where attempt_id = ${id} order by left_at`;
  const adjustments = await db()`select s.*, u.username as admin from score_adjustments s left join users u on u.id = s.admin_id where attempt_id = ${id} order by created_at`;
  let dbName = null;
  if (a.database_set_id) { const [s] = await db()`select snapshot->>'name' as name from exam_db_snapshots where exam_id = ${a.exam_id} and database_set_id = ${a.database_set_id}`; dbName = s?.name; }
  return { attempt: a, items, violations, adjustments, database_name: dbName };
});

async function adjustLog(attemptId: string, kind: string, before: any, after: any, reason: string, adminId: string) {
  await db()`insert into score_adjustments(attempt_id, kind, before, after, reason, admin_id) values (${attemptId}, ${kind}, ${db().json(before)}, ${db().json(after)}, ${reason}, ${adminId})`;
}

route('POST', '/admin/attempts/:id/regrade', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const [before] = await db()`select raw_score, final_score, status from exam_attempts where id = ${id}`;
  if (!before) throw new HttpError(404, 'Không tìm thấy lượt thi.');
  if (before.status === 'in_progress') throw new HttpError(400, 'Lượt thi chưa nộp.');
  const after = await gradeAttempt(id);
  await adjustLog(id, 'regrade', before, { raw_score: after.raw_score, final_score: after.final_score }, str(ctx.body?.reason, 'Lý do', { optional: true, max: 500 }) || 'Chấm lại', ctx.user!.id);
  await logActivity(ctx, 'attempt.regrade', id);
  return after;
});

route('POST', '/admin/exams/:id/regrade-all', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const rows = await db()`select id from exam_attempts where exam_id = ${id} and status <> 'in_progress'`;
  for (const r of rows) await gradeAttempt(r.id);
  await logActivity(ctx, 'exam.regrade_all', id, { n: rows.length });
  return { regraded: rows.length };
});

route('POST', '/admin/attempts/:id/adjust', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const reason = str(ctx.body?.reason, 'Lý do điều chỉnh', { min: 3, max: 500 });
  const adj = num(ctx.body?.manual_adjustment, 'Điểm cộng/trừ', { min: -1000, max: 1000 });
  const [before] = await db()`select manual_adjustment, final_score from exam_attempts where id = ${id}`;
  if (!before) throw new HttpError(404, 'Không tìm thấy lượt thi.');
  await db()`update exam_attempts set manual_adjustment = ${adj} where id = ${id}`;
  const after = await recomputeFinal(id);
  await adjustLog(id, 'score', before, { manual_adjustment: adj, final_score: after.final_score }, reason, ctx.user!.id);
  await logActivity(ctx, 'attempt.adjust_score', id, { adj, reason });
  return after;
});

route('POST', '/admin/attempts/:id/penalty', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const reason = str(ctx.body?.reason, 'Lý do điều chỉnh', { min: 3, max: 500 });
  const reset = ctx.body?.reset === true;
  const [before] = await db()`select a.penalty_rate, a.penalty_override, a.violation_count, a.final_score, c.lock_penalty, to_jsonb(c)->'penalty_steps' as penalty_steps from exam_attempts a join exam_configs c on c.exam_id = a.exam_id where a.id = ${id}`;
  if (!before) throw new HttpError(404, 'Không tìm thấy lượt thi.');
  const rate = reset ? ruleFor(before.violation_count, stepsOf(before)).rate : num(ctx.body?.penalty_rate, 'Tỷ lệ trừ điểm', { min: 0, max: 1 });
  await db()`update exam_attempts set penalty_rate = ${rate}, penalty_override = ${!reset} where id = ${id}`;
  const after = await recomputeFinal(id);
  await adjustLog(id, 'penalty', before, { penalty_rate: rate, final_score: after.final_score, override: !reset }, reason, ctx.user!.id);
  await logActivity(ctx, 'attempt.adjust_penalty', id, { rate, reason });
  return after;
});

route('POST', '/admin/violations/:id/void', 'admin', async (ctx) => {
  const vid = int(ctx.params.id, 'Mã vi phạm');
  const reason = str(ctx.body?.reason, 'Lý do', { min: 3, max: 500 });
  const voided = ctx.body?.voided !== false;
  const [v] = await db()`update exam_violations set voided = ${voided} where id = ${vid} returning attempt_id`;
  if (!v) throw new HttpError(404, 'Không tìm thấy vi phạm.');
  const [before] = await db()`select a.violation_count, a.penalty_rate, a.penalty_override, a.final_score, c.lock_penalty, to_jsonb(c)->'penalty_steps' as penalty_steps from exam_attempts a join exam_configs c on c.exam_id = a.exam_id where a.id = ${v.attempt_id}`;
  const [{ n }] = await db()`select count(*)::int as n from exam_violations where attempt_id = ${v.attempt_id} and not voided`;
  const rate = before.penalty_override ? Number(before.penalty_rate) : ruleFor(n, stepsOf(before)).rate;
  await db()`update exam_attempts set violation_count = ${n}, penalty_rate = ${rate} where id = ${v.attempt_id}`;
  const after = await recomputeFinal(v.attempt_id);
  await adjustLog(v.attempt_id, 'violation_void', before, { violation_count: n, penalty_rate: rate, final_score: after.final_score, violation_id: vid, voided }, reason, ctx.user!.id);
  await logActivity(ctx, 'violation.void', String(vid), { reason, voided });
  return after;
});

route('POST', '/admin/attempts/:id/force-submit', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const reason = str(ctx.body?.reason, 'Lý do', { min: 3, max: 500 });
  const r = await finalizeAttempt(id, 'teacher');
  if (!r) throw new HttpError(400, 'Lượt thi đã được nộp.');
  await adjustLog(id, 'score', null, { submit_type: 'teacher' }, reason, ctx.user!.id);
  await logActivity(ctx, 'attempt.force_submit', id, { reason });
  return { ok: true };
});

route('POST', '/admin/attempts/:id/reopen', 'admin', async (ctx) => {
  const id = uuid(ctx.params.id);
  const reason = str(ctx.body?.reason, 'Lý do', { min: 3, max: 500 });
  const minutes = int(ctx.body?.minutes, 'Số phút', { min: 1, max: 300 });
  const [before] = await db()`select status, submit_type, deadline_at, violation_count from exam_attempts where id = ${id}`;
  if (!before) throw new HttpError(404, 'Không tìm thấy lượt thi.');
  if (before.status === 'in_progress') throw new HttpError(400, 'Lượt thi đang diễn ra.');
  const [act] = await db()`select 1 from exam_attempts a2 join exam_attempts a on a.exam_id = a2.exam_id and a.user_id = a2.user_id where a.id = ${id} and a2.status = 'in_progress'`;
  if (act) throw new HttpError(400, 'Học sinh đang có một lượt thi khác chưa nộp.');
  await db()`update exam_attempts set status = 'in_progress', submitted_at = null, submit_type = null, graded_at = null, deadline_at = now() + make_interval(mins => ${minutes}) where id = ${id}`;
  await adjustLog(id, 'unlock', before, { status: 'in_progress', minutes }, reason, ctx.user!.id);
  await logActivity(ctx, 'attempt.reopen', id, { minutes, reason });
  return { ok: true };
});

route('POST', '/admin/exams/:id/retake', 'admin', async (ctx) => {
  const examId = uuid(ctx.params.id);
  const userId = uuid(ctx.body?.userId, 'Mã học sinh');
  const reason = str(ctx.body?.reason, 'Lý do', { min: 3, max: 500 });
  await db()`insert into exam_retake_grants(exam_id, user_id, extra_attempts, reason, granted_by) values (${examId}, ${userId}, 1, ${reason}, ${ctx.user!.id})`;
  const [last] = await db()`select id from exam_attempts where exam_id = ${examId} and user_id = ${userId} order by attempt_no desc limit 1`;
  if (last) await adjustLog(last.id, 'retake', null, { extra_attempts: 1 }, reason, ctx.user!.id);
  await logActivity(ctx, 'exam.grant_retake', examId, { userId, reason });
  return { ok: true };
});

// ---------- kết quả & xuất điểm ----------
async function resultRows(q: URLSearchParams) {
  const examId = q.get('examId'); const classId = Number(q.get('classId') || 0); const userQ = (q.get('q') || '').toLowerCase();
  const from = q.get('from'); const to = q.get('to');
  if (examId && !isUuid(examId)) throw new HttpError(400, 'Mã bài kiểm tra không hợp lệ.');
  return db()`select a.id, a.exam_id, e.title, a.attempt_no, a.variant_code, a.status, a.submit_type, a.started_at, a.submitted_at, a.mcq_score, a.tf_score, a.sql_score, a.raw_score,
      a.violation_count, a.penalty_rate, a.manual_adjustment, a.final_score, e.total_points, p.full_name, p.seq_no, c.name as class_name, u.username, a.graded_at
    from exam_attempts a join exams e on e.id = a.exam_id join users u on u.id = a.user_id left join student_profiles p on p.user_id = a.user_id left join classes c on c.id = p.class_id
    where a.status <> 'in_progress'
      ${examId ? db()`and a.exam_id = ${examId}` : db()``} ${classId ? db()`and p.class_id = ${classId}` : db()``}
      ${userQ ? db()`and (lower(p.full_name) like ${'%' + userQ + '%'} or lower(u.username) like ${'%' + userQ + '%'})` : db()``}
      ${from ? db()`and a.submitted_at >= ${new Date(from)}` : db()``} ${to ? db()`and a.submitted_at < ${new Date(new Date(to).getTime() + 86400000)}` : db()``}
    order by c.name, p.seq_no, e.title, a.attempt_no limit 5000`;
}

route('GET', '/admin/results', 'admin', async (ctx) => {
  if (ctx.query.get('examId')) await sweepExpired(ctx.query.get('examId')!);
  const rows = await resultRows(ctx.query);
  const scores = rows.map((r) => Number(r.final_score) / Number(r.total_points) * 10).filter((x) => Number.isFinite(x));
  const stats = scores.length ? { count: scores.length, avg: round(scores.reduce((a, b) => a + b, 0) / scores.length, 2), max: round(Math.max(...scores), 2), min: round(Math.min(...scores), 2), passRate: round(scores.filter((s) => s >= 5).length / scores.length, 3) } : null;
  return { rows: rows.map((r) => ({ ...r, submit_label: SUBMIT_LABEL[r.submit_type] || '', status_label: ATT_STATUS[r.status] })), stats };
});

route('GET', '/admin/results/export', 'admin', async (ctx) => {
  const rows = await resultRows(ctx.query);
  const dur = (a: any) => { if (!a.submitted_at) return ''; const s = Math.round((+new Date(a.submitted_at) - +new Date(a.started_at)) / 1000); return `${Math.floor(s / 60)} phút ${s % 60} giây`; };
  await logActivity(ctx, 'results.export', `${rows.length} bài`);
  const title = ctx.query.get('examId') && rows[0] ? rows[0].title : 'Tổng hợp';
  return xlsxResponse(`bang-diem-${title.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.xlsx`, [{
    name: 'Bảng điểm',
    columns: [
      { header: 'STT', key: 'seq_no', width: 6 }, { header: 'Lớp', key: 'class_name', width: 8 }, { header: 'Họ và tên', key: 'full_name', width: 26 },
      ...(ctx.query.get('examId') ? [] : [{ header: 'Bài kiểm tra', key: 'title', width: 28 }]),
      { header: 'Mã đề', key: 'variant_code', width: 8 }, { header: 'Điểm trắc nghiệm', key: 'mcq_score', width: 10 }, { header: 'Điểm đúng/sai', key: 'tf_score', width: 10 },
      { header: 'Điểm SQL', key: 'sql_score', width: 10 }, { header: 'Tổng điểm trước xử lý', key: 'raw_score', width: 12 }, { header: 'Số lần vi phạm', key: 'violation_count', width: 10 },
      { header: 'Tỷ lệ trừ điểm', key: 'penalty', width: 10 }, { header: 'Điều chỉnh của GV', key: 'manual_adjustment', width: 10 }, { header: 'Điểm cuối cùng', key: 'final_score', width: 10 },
      { header: 'Thời gian làm bài', key: 'duration', width: 16 }, { header: 'Thời điểm nộp', key: 'submitted', width: 20 }, { header: 'Trạng thái', key: 'state', width: 18 },
    ],
    rows: rows.map((r) => ({
      ...r, mcq_score: round(Number(r.mcq_score || 0), 2), tf_score: round(Number(r.tf_score || 0), 2), sql_score: round(Number(r.sql_score || 0), 2), raw_score: round(Number(r.raw_score || 0), 2),
      penalty: `${Math.round(Number(r.penalty_rate) * 100)}%`, duration: dur(r), submitted: fmt(r.submitted_at), state: `${ATT_STATUS[r.status]}${r.submit_type ? ' – ' + SUBMIT_LABEL[r.submit_type] : ''}`,
    })),
  }]);
});

route('GET', '/admin/exam-meta', 'admin', async () => {
  const sets = await db()`select ds.id, ds.name, ds.status, (select count(*)::int from sql_tasks t where t.database_set_id = ds.id and t.status = 'active' and t.verified) as active_tasks from database_sets ds order by ds.id`;
  const topics = await db()`select t.id, t.code, t.name, t.chapter,
      (select count(*)::int from questions q where q.topic_id = t.id and q.type = 'mcq' and q.status = 'active' and to_jsonb(q)->>'variant_of' is null) as mcq,
      (select count(*)::int from questions q where q.topic_id = t.id and q.type = 'tf' and q.status = 'active' and to_jsonb(q)->>'variant_of' is null) as tf,
      (select coalesce(json_object_agg(x.level, x.n), '{}') from (select q.level, count(*)::int as n from questions q where q.topic_id = t.id and q.type = 'mcq' and q.status = 'active' and to_jsonb(q)->>'variant_of' is null group by q.level) x) as mcq_lv,
      (select coalesce(json_object_agg(x.level, x.n), '{}') from (select q.level, count(*)::int as n from questions q where q.topic_id = t.id and q.type = 'tf' and q.status = 'active' and to_jsonb(q)->>'variant_of' is null group by q.level) x) as tf_lv
    from topics t where t.is_active order by t.sort_order`;
  // Chỉ những lớp đã có học sinh đăng ký (học sinh tự nhập tên lớp khi đăng ký).
  const classes = await db()`select c.id, c.name,
      count(p.user_id) filter (where u.status = 'approved')::int as approved,
      count(p.user_id)::int as students
    from classes c left join student_profiles p on p.class_id = c.id left join users u on u.id = p.user_id
    group by c.id order by c.name`;
  return { sets, topics, classes, slotLabels: SLOT_LABEL };
});

export { countOf };

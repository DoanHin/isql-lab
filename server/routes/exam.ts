import { db } from '../db.js';
import { route, HttpError, str, uuid, isUuid } from '../http.js';
import { examPhase, finalizeAttempt, generateAttempt, recomputeFinal, ruleFor, sweepExpired, PHASE_LABEL } from '../exam/engine.js';
import { stepsOf } from '../../src/lib/penalty.js';
import { runPublic } from '../sql/grader.js';
import { publicTables } from '../sql/sets.js';
import { logActivity, rateLimit } from '../util.js';

const KIND_LABEL: Record<string, string> = { regular: 'Kiểm tra thường xuyên', midterm: 'Kiểm tra giữa kỳ', final: 'Kiểm tra cuối kỳ', mock: 'Kiểm tra thử', practical: 'Kiểm tra thực hành' };

async function ownAttempt(id: string, userId: string) {
  if (!isUuid(id)) throw new HttpError(400, 'Mã lượt thi không hợp lệ.');
  const [a] = await db()`select a.*, e.title, e.kind, e.duration_minutes, e.results_published, e.close_at, e.total_points, c.proctoring_enabled, c.lock_penalty, to_jsonb(c)->'penalty_steps' as penalty_steps, c.show_score_after_submit, c.show_answers_after_publish
    from exam_attempts a join exams e on e.id = a.exam_id join exam_configs c on c.exam_id = e.id where a.id = ${id}`;
  if (!a || a.user_id !== userId) throw new HttpError(404, 'Không tìm thấy lượt thi.');
  return a;
}

async function expireIfNeeded(a: any) {
  if (a.status === 'in_progress' && new Date(a.deadline_at).getTime() + 20_000 < Date.now()) {
    await finalizeAttempt(a.id, 'timeout');
    const [b] = await db()`select status, submit_type, submitted_at from exam_attempts where id = ${a.id}`;
    Object.assign(a, b);
  }
}

route('GET', '/exams/available', 'student', async (ctx) => {
  const u = ctx.user!;
  const mine = await db()`select id from exam_attempts where user_id = ${u.id} and status = 'in_progress' and deadline_at + interval '20 seconds' < now()`;
  for (const m of mine) await finalizeAttempt(m.id, 'timeout');
  const exams = await db()`
    select e.id, e.title, e.description, e.kind, e.status, e.results_published, e.duration_minutes, e.max_attempts, e.total_points,
      ${u.role === 'admin' ? db()`e.open_at, e.close_at` : db()`coalesce((select ec.open_at from exam_classes ec where ec.exam_id = e.id and ec.class_id = ${u.class_id}), e.open_at) as open_at,
      coalesce((select ec.close_at from exam_classes ec where ec.exam_id = e.id and ec.class_id = ${u.class_id}), e.close_at) as close_at`},
      (e.access_code is not null and e.access_code <> '') as need_code, c.proctoring_enabled, c.lock_penalty, to_jsonb(c)->'penalty_steps' as penalty_steps, c.show_score_after_submit,
      (select count(*)::int from exam_attempts a where a.exam_id = e.id and a.user_id = ${u.id} and a.status <> 'in_progress') as used,
      (select coalesce(sum(extra_attempts), 0)::int from exam_retake_grants g where g.exam_id = e.id and g.user_id = ${u.id}) as extra,
      (select id from exam_attempts a where a.exam_id = e.id and a.user_id = ${u.id} and a.status = 'in_progress' limit 1) as active_attempt_id
    from exams e join exam_configs c on c.exam_id = e.id
    where e.status = 'released' ${u.role === 'admin' ? db()`` : db()`and exists (select 1 from exam_classes ec where ec.exam_id = e.id and ec.class_id = ${u.class_id})`}
    order by open_at desc nulls last`;
  const attempts = await db()`select a.id, a.exam_id, a.attempt_no, a.variant_code, a.status, a.submit_type, a.started_at, a.submitted_at, a.final_score, a.violation_count
    from exam_attempts a where a.user_id = ${u.id} order by a.started_at desc`;
  return exams.map((e) => {
    const phase = examPhase(e);
    const allowed = e.max_attempts + e.extra;
    const showScore = e.results_published || e.show_score_after_submit;
    return {
      ...e, penalty_steps: stepsOf(e), kind_label: KIND_LABEL[e.kind], phase, phase_label: PHASE_LABEL[phase], remaining: Math.max(0, allowed - e.used),
      attempts: attempts.filter((a) => a.exam_id === e.id).map((a) => ({ ...a, final_score: showScore ? a.final_score : null })),
    };
  });
});

route('POST', '/exams/:id/start', 'student', async (ctx) => {
  const u = ctx.user!;
  const examId = uuid(ctx.params.id, 'Mã bài kiểm tra');
  const [e] = await db()`select e.*, row_to_json(c) as cfg from exams e join exam_configs c on c.exam_id = e.id where e.id = ${examId}`;
  if (!e || e.status !== 'released') throw new HttpError(404, 'Không tìm thấy bài kiểm tra.');
  if (u.role !== 'admin') {
    const [inClass] = await db()`select open_at, close_at from exam_classes where exam_id = ${examId} and class_id = ${u.class_id}`;
    if (!inClass) throw new HttpError(403, 'Lớp của bạn không được tham gia bài kiểm tra này.');
    // Giờ riêng của lớp (nếu có) thay cho giờ chung: dùng cho cả kiểm tra giờ mở và hạn nộp bài.
    if (inClass.open_at) e.open_at = inClass.open_at;
    if (inClass.close_at) e.close_at = inClass.close_at;
  }
  const [active] = await db()`select id from exam_attempts where exam_id = ${examId} and user_id = ${u.id} and status = 'in_progress'`;
  if (active) return { attemptId: active.id, resumed: true };
  const phase = examPhase(e);
  if (phase === 'scheduled') throw new HttpError(400, 'Bài kiểm tra chưa đến thời gian mở đề.');
  if (phase !== 'ongoing') throw new HttpError(400, 'Bài kiểm tra đã đóng.');
  if (e.access_code && String(ctx.body?.accessCode ?? '').trim() !== e.access_code) {
    await rateLimit(`code:${u.id}:${examId}`, 10, 600, 'Nhập sai mã truy cập quá nhiều lần. Vui lòng thử lại sau.');
    throw new HttpError(400, 'Mã truy cập không đúng.');
  }
  if (e.cfg.proctoring_enabled && ctx.body?.acceptRules !== true) throw new HttpError(400, 'Bạn cần xác nhận đã đọc quy chế giám sát trước khi bắt đầu.');
  const [{ used }] = await db()`select count(*)::int as used from exam_attempts where exam_id = ${examId} and user_id = ${u.id}`;
  const [{ extra }] = await db()`select coalesce(sum(extra_attempts), 0)::int as extra from exam_retake_grants where exam_id = ${examId} and user_id = ${u.id}`;
  if (used >= e.max_attempts + extra) throw new HttpError(400, 'Bạn đã hết số lần được phép làm bài kiểm tra này.');
  try {
    const att = await db().begin((tx) => generateAttempt(tx, e, e.cfg, u.id, used + 1));
    await logActivity(ctx, 'exam.start', e.title, { attemptId: att.id, variant: att.variant_code });
    return { attemptId: att.id, resumed: false };
  } catch (err: any) {
    if (err?.code === '23505') {
      const [a] = await db()`select id from exam_attempts where exam_id = ${examId} and user_id = ${u.id} and status = 'in_progress'`;
      if (a) return { attemptId: a.id, resumed: true };
    }
    throw err;
  }
});

route('GET', '/attempts/:id', 'student', async (ctx) => {
  const a = await ownAttempt(ctx.params.id, ctx.user!.id);
  await expireIfNeeded(a);
  const u = ctx.user!;
  const base = {
    attempt: { id: a.id, status: a.status, variant_code: a.variant_code, started_at: a.started_at, deadline_at: a.deadline_at, submitted_at: a.submitted_at, submit_type: a.submit_type, violation_count: a.violation_count, penalty_rate: a.penalty_rate, attempt_no: a.attempt_no },
    exam: { id: a.exam_id, title: a.title, kind_label: KIND_LABEL[a.kind], duration_minutes: a.duration_minutes, proctoring_enabled: a.proctoring_enabled, total_points: a.total_points, penalty_steps: stepsOf(a) },
    student: { full_name: u.full_name, class_name: u.class_name, seq_no: u.seq_no, username: u.username },
    server_now: new Date().toISOString(),
  };
  if (a.status !== 'in_progress') {
    const showScore = a.results_published || a.show_score_after_submit;
    return { ...base, finished: true, score: showScore ? { final_score: a.final_score, raw_score: a.raw_score, penalty_rate: a.penalty_rate } : null, results_published: a.results_published };
  }
  await db()`update exam_attempts set last_seen_at = now() where id = ${a.id}`;
  const qs = await db()`select aq.id, aq.section, aq.position, aq.points, aq.display, sa.answer, coalesce(sa.flagged, false) as flagged, ss.sql
    from attempt_questions aq left join student_answers sa on sa.attempt_question_id = aq.id left join sql_submissions ss on ss.attempt_question_id = aq.id
    where aq.attempt_id = ${a.id} order by case aq.section when 'mcq' then 1 when 'tf' then 2 else 3 end, aq.position`;
  let database = null;
  if (a.database_set_id) {
    const [s] = await db()`select snapshot from exam_db_snapshots where exam_id = ${a.exam_id} and database_set_id = ${a.database_set_id}`;
    const snap = s.snapshot;
    const pub = snap.datasets.find((d: any) => d.isPublic);
    database = { name: snap.name, description: snap.description, diagram: snap.diagram, tables: await publicTables(snap.schema, pub.seed) };
  }
  return { ...base, finished: false, questions: qs, database };
});

function assertWritable(a: any) {
  if (a.status !== 'in_progress') throw new HttpError(409, a.status === 'locked' ? 'Bài thi đã bị kết thúc do vi phạm quy chế.' : 'Bài thi đã được nộp, không thể sửa câu trả lời.');
  if (new Date(a.deadline_at).getTime() + 20_000 < Date.now()) throw new HttpError(409, 'Đã hết thời gian làm bài.');
}

async function saveItems(attemptId: string, items: any[]) {
  if (!Array.isArray(items)) return 0;
  if (items.length > 200) throw new HttpError(400, 'Quá nhiều câu trả lời trong một lần lưu.');
  const ids = items.map((i) => i?.id).filter(isUuid);
  if (!ids.length) return 0;
  const owned = new Map((await db()`select id, section from attempt_questions where attempt_id = ${attemptId} and id = any(${ids})`).map((r) => [r.id, r.section]));
  let n = 0;
  for (const it of items) {
    const sec = owned.get(it?.id);
    if (!sec) continue;
    if (sec === 'sql') {
      if (typeof it.sql === 'string') {
        const sql = it.sql.slice(0, 5000);
        await db()`insert into sql_submissions(attempt_question_id, attempt_id, sql, updated_at) values (${it.id}, ${attemptId}, ${sql}, now())
          on conflict (attempt_question_id) do update set sql = excluded.sql, updated_at = now()`;
      }
    }
    let answer: any = undefined;
    if (sec === 'mcq' && 'choice' in it) answer = { choice: ['A', 'B', 'C', 'D'].includes(it.choice) ? it.choice : null };
    if (sec === 'tf' && it.statements && typeof it.statements === 'object') {
      const st: Record<string, boolean | null> = {};
      for (const k of ['a', 'b', 'c', 'd']) st[k] = typeof it.statements[k] === 'boolean' ? it.statements[k] : null;
      answer = { statements: st };
    }
    const flagged = typeof it.flagged === 'boolean' ? it.flagged : null;
    if (answer !== undefined || flagged !== null) {
      await db()`insert into student_answers(attempt_question_id, attempt_id, answer, flagged, updated_at)
        values (${it.id}, ${attemptId}, ${answer === undefined ? null : db().json(answer)}, ${flagged ?? false}, now())
        on conflict (attempt_question_id) do update set
          answer = case when ${answer === undefined} then student_answers.answer else excluded.answer end,
          flagged = case when ${flagged === null} then student_answers.flagged else excluded.flagged end,
          updated_at = now()`;
    }
    n++;
  }
  return n;
}

route('PUT', '/attempts/:id/answers', 'student', async (ctx) => {
  const a = await ownAttempt(ctx.params.id, ctx.user!.id);
  assertWritable(a);
  const saved = await saveItems(a.id, ctx.body?.items);
  await db()`update exam_attempts set last_seen_at = now() where id = ${a.id}`;
  return { ok: true, saved, server_now: new Date().toISOString(), deadline_at: a.deadline_at };
});

route('POST', '/attempts/:id/run', 'student', async (ctx) => {
  const a = await ownAttempt(ctx.params.id, ctx.user!.id);
  assertWritable(a);
  const limit = Number(process.env.SQL_RATE_LIMIT_PER_MINUTE || 30);
  await rateLimit(`sqlrun:${ctx.user!.id}`, limit, 60, 'Bạn chạy SQL quá nhiều lần trong một phút. Vui lòng chờ giây lát.');
  const aqId = uuid(ctx.body?.id, 'Mã câu hỏi');
  const [q] = await db()`select id from attempt_questions where id = ${aqId} and attempt_id = ${a.id} and section = 'sql'`;
  if (!q) throw new HttpError(404, 'Không tìm thấy câu hỏi.');
  const sql = str(ctx.body?.sql, 'Câu lệnh SQL', { max: 5000 });
  await db()`insert into sql_submissions(attempt_question_id, attempt_id, sql, run_count, updated_at) values (${aqId}, ${a.id}, ${sql}, 1, now())
    on conflict (attempt_question_id) do update set sql = excluded.sql, run_count = sql_submissions.run_count + 1, updated_at = now()`;
  const [s] = await db()`select snapshot from exam_db_snapshots where exam_id = ${a.exam_id} and database_set_id = ${a.database_set_id}`;
  const pub = s.snapshot.datasets.find((d: any) => d.isPublic);
  // Chỉ chạy trên dữ liệu công khai, KHÔNG chấm và KHÔNG trả về thông tin đúng/sai trong khi thi.
  return runPublic(s.snapshot.schema, pub.seed, sql);
});

route('POST', '/attempts/:id/submit', 'student', async (ctx) => {
  const a = await ownAttempt(ctx.params.id, ctx.user!.id);
  if (a.status !== 'in_progress') return { ok: true, already: true, status: a.status };
  if (new Date(a.deadline_at).getTime() + 20_000 >= Date.now()) await saveItems(a.id, ctx.body?.items);
  const late = new Date(a.deadline_at).getTime() < Date.now();
  const r = await finalizeAttempt(a.id, ctx.body?.auto === true || late ? 'timeout' : 'manual');
  await logActivity(ctx, 'exam.submit', a.title, { attemptId: a.id, auto: !!ctx.body?.auto });
  return { ok: true, already: !r };
});

/**
 * Ghi nhận rời trang thi. Máy chủ quyết định số lần vi phạm, mức phạt và quyền tiếp tục làm bài.
 * Mỗi lần rời trang có một mã sự kiện duy nhất do trình duyệt sinh ra → chống ghi nhận trùng.
 */
route('POST', '/attempts/:id/violations', 'student', async (ctx) => {
  const a = await ownAttempt(ctx.params.id, ctx.user!.id);
  const events = Array.isArray(ctx.body?.events) ? ctx.body.events.slice(0, 20) : [];
  if (!a.proctoring_enabled) return { violation_count: a.violation_count, penalty_rate: a.penalty_rate, status: a.status, ignored: true };
  let lastMsg: string | null = null;
  for (const ev of events) {
    const eid = typeof ev?.id === 'string' ? ev.id.slice(0, 64) : null;
    if (!eid) continue;
    const at = clampTime(ev.at, a.started_at);
    if (ev.kind === 'return') {
      await db()`update exam_violations set returned_at = ${at}, duration_ms = greatest(0, (extract(epoch from (${at}::timestamptz - left_at)) * 1000)::int)
        where attempt_id = ${a.id} and client_event_id = ${eid} and returned_at is null`;
      continue;
    }
    if (ev.kind !== 'leave') continue;
    const res = await db().begin(async (tx) => {
      const [cur] = await tx`select status, violation_count, penalty_override, penalty_rate from exam_attempts where id = ${a.id} for update`;
      if (cur.status !== 'in_progress') return null;
      const [dup] = await tx`select 1 from exam_violations where attempt_id = ${a.id} and client_event_id = ${eid}`;
      if (dup) return null;
      const n = cur.violation_count + 1;
      const rule = ruleFor(n, stepsOf(a));
      const rate = cur.penalty_override ? Number(cur.penalty_rate) : rule.rate;
      const lock = rule.lock;
      await tx`insert into exam_violations(attempt_id, exam_id, user_id, client_event_id, signal, left_at, violation_no, action, penalty_rate, attempt_status)
        values (${a.id}, ${a.exam_id}, ${a.user_id}, ${eid}, ${String(ev.signal || 'visibility').slice(0, 30)}, ${at}, ${n}, ${rule.action}, ${rate}, ${lock ? 'locked' : 'in_progress'})`;
      await tx`update exam_attempts set violation_count = ${n}, penalty_rate = ${rate} where id = ${a.id}`;
      return { n, lock, message: rule.message };
    });
    if (res) {
      lastMsg = res.message;
      if (res.lock) {
        await finalizeAttempt(a.id, 'violation', 'locked');
        await logActivity(ctx, 'exam.locked_violation', a.title, { attemptId: a.id });
      }
    }
  }
  const [cur] = await db()`select status, violation_count, penalty_rate, final_score from exam_attempts where id = ${a.id}`;
  if (cur.status !== 'in_progress') await recomputeFinal(a.id);
  return { violation_count: cur.violation_count, penalty_rate: cur.penalty_rate, status: cur.status, message: lastMsg ?? ruleFor(cur.violation_count, stepsOf(a)).message };
});

function clampTime(v: unknown, startedAt: Date) {
  const now = Date.now();
  const t = typeof v === 'string' || typeof v === 'number' ? new Date(v).getTime() : NaN;
  if (!Number.isFinite(t)) return new Date(now);
  return new Date(Math.min(now, Math.max(new Date(startedAt).getTime(), t)));
}

route('GET', '/attempts/:id/review', 'student', async (ctx) => {
  const a = await ownAttempt(ctx.params.id, ctx.user!.id);
  if (a.status === 'in_progress') throw new HttpError(400, 'Bài thi chưa được nộp.');
  if (!a.results_published) {
    if (a.show_score_after_submit) return { published: false, score: { final_score: a.final_score, raw_score: a.raw_score, penalty_rate: a.penalty_rate, violation_count: a.violation_count } };
    throw new HttpError(403, 'Giáo viên chưa công bố kết quả bài kiểm tra này.');
  }
  const score = { final_score: a.final_score, raw_score: a.raw_score, mcq_score: a.mcq_score, tf_score: a.tf_score, sql_score: a.sql_score, penalty_rate: a.penalty_rate, violation_count: a.violation_count, manual_adjustment: a.manual_adjustment };
  if (!a.show_answers_after_publish) return { published: true, score, title: a.title };
  const items = await db()`select aq.section, aq.position, aq.points, aq.display, aq.snapshot, sa.answer, ss.sql, g.score, g.is_correct, g.detail
    from attempt_questions aq left join student_answers sa on sa.attempt_question_id = aq.id left join sql_submissions ss on ss.attempt_question_id = aq.id
    left join grading_results g on g.attempt_question_id = aq.id where aq.attempt_id = ${a.id}
    order by case aq.section when 'mcq' then 1 when 'tf' then 2 else 3 end, aq.position`;
  return {
    published: true, title: a.title, score,
    items: items.map((i) => ({
      section: i.section, position: i.position, points: i.points, score: i.score, is_correct: i.is_correct, display: i.display, answer: i.answer, sql: i.sql,
      explanation: i.snapshot.explanation ?? null,
      correct: i.section === 'mcq' ? i.snapshot.options.find((o: any) => o.is_correct)?.label : i.section === 'tf' ? i.snapshot.statements.map((s: any) => ({ id: s.label, is_true: s.is_true, explanation: s.explanation })) : null,
      reference_sql: i.section === 'sql' ? i.snapshot.reference_sql : null,
      tests: i.section === 'sql' ? (i.detail?.tests || []).map((t: any) => ({ name: t.name, ok: t.ok, message: t.isPublic ? t.message : (t.ok ? 'Đạt' : 'Chưa đạt') })) : null,
    })),
  };
});

route('POST', '/system/sweep', 'admin', async () => ({ finalized: await sweepExpired() }));

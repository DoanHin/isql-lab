/**
 * Lõi kỳ thi: kiểm tra ma trận, phát hành đề (chụp ảnh ngân hàng), sinh đề riêng cho từng học sinh,
 * chấm bài, xử lý hết giờ và tính điểm cuối cùng.
 */
import { pct } from '../../src/lib/penalty.js';
import { randomInt } from 'node:crypto';
import { db, type Tx } from '../db.js';
import { HttpError } from '../http.js';
import { gradeSql, type Skill } from '../sql/grader.js';
import { loadSetSnapshot } from '../sql/sets.js';
import { round, shuffle, LEVEL_LABEL, SKILL_LABEL } from '../util.js';

export type SlotSkill = Skill | 'modify' | 'update_delete' | 'any_query';
export const SLOT_SKILLS: Record<SlotSkill, Skill[]> = {
  select: ['select'], where: ['where'], where_combo: ['where_combo'], order_by: ['order_by'], join: ['join'],
  insert: ['insert'], update: ['update'], delete: ['delete'],
  modify: ['insert', 'update', 'delete'], update_delete: ['update', 'delete'],
  any_query: ['select', 'where', 'where_combo', 'order_by', 'join'],
};
export const SLOT_LABEL: Record<SlotSkill, string> = {
  ...(SKILL_LABEL as Record<Skill, string>), modify: 'INSERT/UPDATE/DELETE', update_delete: 'UPDATE hoặc DELETE', any_query: 'Truy vấn bất kỳ (SELECT)',
};

export interface MatrixRow { topicIds: number[]; level: 'NB' | 'TH' | 'VD' | null; count: number }
export interface Matrix { mcq: MatrixRow[]; tf: MatrixRow[]; sql: { slots: SlotSkill[] } }

export function normalizeMatrix(m: any): Matrix {
  const rows = (arr: any): MatrixRow[] => (Array.isArray(arr) ? arr : []).map((r: any) => ({
    topicIds: Array.isArray(r?.topicIds) ? r.topicIds.map(Number).filter((x: number) => Number.isInteger(x) && x > 0) : [],
    level: ['NB', 'TH', 'VD'].includes(r?.level) ? r.level : null,
    count: Math.max(0, Math.min(200, Math.floor(Number(r?.count) || 0))),
  })).filter((r: MatrixRow) => r.count > 0);
  const slots = (Array.isArray(m?.sql?.slots) ? m.sql.slots : []).filter((s: string) => s in SLOT_SKILLS).slice(0, 30);
  return { mcq: rows(m?.mcq), tf: rows(m?.tf), sql: { slots } };
}

export const countOf = (rows: MatrixRow[]) => rows.reduce((s, r) => s + r.count, 0);

export function examPhase(e: any, now = new Date()) {
  if (e.status === 'draft') return 'draft';
  if (e.results_published) return 'published';
  if (e.open_at && now < e.open_at) return 'scheduled';
  if (e.close_at && now > e.close_at) return 'ended';
  return 'ongoing';
}
export const PHASE_LABEL: Record<string, string> = { draft: 'Bản nháp', scheduled: 'Đã lên lịch', ongoing: 'Đang diễn ra', ended: 'Đã kết thúc', published: 'Đã công bố kết quả' };

// ---------- phân bổ câu hỏi theo ma trận ----------
interface PoolItem { source_id: string; topic_id: number | null; level: string | null; skill?: string | null; database_set_id?: number | null; snapshot: any }

const rowMatches = (r: MatrixRow, it: PoolItem) => (!r.topicIds.length || r.topicIds.includes(Number(it.topic_id))) && (!r.level || r.level === it.level);

function pickLeastUsed<T extends { source_id: string }>(cands: T[], n: number, usage: Map<string, number>): T[] {
  const withKey = cands.map((c) => ({ c, u: usage.get(c.source_id) || 0, r: randomInt(0, 1 << 30) }));
  withKey.sort((a, b) => a.u - b.u || a.r - b.r);
  return withKey.slice(0, n).map((x) => x.c);
}

function allocateRows(rows: MatrixRow[], items: PoolItem[], usage: Map<string, number>) {
  const order = rows.map((r, i) => ({ r, i, size: items.filter((it) => rowMatches(r, it)).length })).sort((a, b) => a.size - b.size);
  const used = new Set<string>();
  const picked: PoolItem[][] = rows.map(() => []);
  const shortages: { row: MatrixRow; need: number; have: number }[] = [];
  for (const { r, i } of order) {
    const cands = items.filter((it) => rowMatches(r, it) && !used.has(it.source_id));
    if (cands.length < r.count) shortages.push({ row: r, need: r.count, have: cands.length });
    const sel = pickLeastUsed(cands, r.count, usage);
    sel.forEach((s) => used.add(s.source_id));
    picked[i] = sel;
  }
  return { picked, shortages };
}

function allocateSlots(slots: SlotSkill[], tasks: PoolItem[], usage: Map<string, number>) {
  const order = slots.map((s, i) => ({ s, i, size: tasks.filter((t) => SLOT_SKILLS[s].includes(t.skill as Skill)).length })).sort((a, b) => a.size - b.size);
  const used = new Set<string>();
  const picked: (PoolItem | null)[] = slots.map(() => null);
  const missing: SlotSkill[] = [];
  for (const { s, i } of order) {
    const cands = tasks.filter((t) => SLOT_SKILLS[s].includes(t.skill as Skill) && !used.has(t.source_id));
    if (!cands.length) { missing.push(s); continue; }
    const [sel] = pickLeastUsed(cands, 1, usage);
    used.add(sel.source_id); picked[i] = sel;
  }
  return { picked, missing };
}

// ---------- nạp ngân hàng hiện tại (trước khi phát hành) ----------
/**
 * Mỗi câu gốc và các phiên bản của nó chỉ góp MỘT câu vào đề: phiên bản chưa ra ở đề nào, hoặc ra lâu nhất.
 * Nhờ vậy lớp thi sau không gặp lại đúng câu mà lớp thi trước vừa làm. Khi ngang nhau thì ưu tiên phiên bản
 * hơn câu gốc, vì câu gốc còn xuất hiện trong phần luyện tập.
 */
export function pickVersions<T extends { source_id: string; family: string; code: string; topic_id: number | null; level: string | null }>(items: T[], lastUsed: Map<string, number>) {
  const groups = new Map<string, T[]>();
  for (const it of items) { const k = `${it.family}|${it.topic_id}|${it.level}`; groups.set(k, [...(groups.get(k) || []), it]); }
  return [...groups.values()].map((g) => {
    const [best] = g.sort((a, b) => (lastUsed.get(a.source_id) ?? 0) - (lastUsed.get(b.source_id) ?? 0) || Number(a.source_id === a.family) - Number(b.source_id === b.family) || a.code.localeCompare(b.code));
    return { ...best, versions: g.length };
  });
}

async function currentBank(sqlx: Tx | ReturnType<typeof db>, types: ('mcq' | 'tf')[]) {
  if (!types.length) return [] as PoolItem[];
  const qs = await sqlx`select q.id, q.code, q.type, q.topic_id, t.name as topic_name, q.level, q.difficulty, q.content, q.explanation, q.version, to_jsonb(q)->>'variant_of' as variant_of
    from questions q join topics t on t.id = q.topic_id where q.status = 'active' and t.is_active and q.type = any(${types})`;
  const ids = qs.map((q) => q.id);
  const opts = ids.length ? await sqlx`select question_id, label, content, is_correct from question_options where question_id = any(${ids}) order by label` : [];
  const sts = ids.length ? await sqlx`select question_id, label, content, is_true, explanation from true_false_statements where question_id = any(${ids}) order by label` : [];
  const by = <T extends { question_id: string }>(arr: T[]) => { const m = new Map<string, T[]>(); for (const a of arr) { if (!m.has(a.question_id)) m.set(a.question_id, []); m.get(a.question_id)!.push(a); } return m; };
  const om = by(opts as any), sm = by(sts as any);
  const used = ids.length ? await sqlx`select pi.source_id, max(e.released_at) as at from exam_pool_items pi join exams e on e.id = pi.exam_id
    where e.status = 'released' and pi.source_id = any(${ids}) group by pi.source_id` : [];
  const lastUsed = new Map<string, number>(used.map((r) => [r.source_id, new Date(r.at).getTime()]));
  const items = qs.filter((q) => (q.type === 'mcq' ? (om.get(q.id)?.length === 4 && om.get(q.id)!.filter((o: any) => o.is_correct).length === 1) : sm.get(q.id)?.length === 4))
    .map((q) => ({
      source_id: q.id as string, family: (q.variant_of || q.id) as string, code: q.code as string, topic_id: q.topic_id as number, level: q.level as string, type: q.type as string,
      snapshot: {
        code: q.code, type: q.type, content: q.content, explanation: q.explanation, topic_id: q.topic_id, topic_name: q.topic_name, level: q.level, difficulty: q.difficulty, version: q.version,
        options: q.type === 'mcq' ? om.get(q.id)!.map((o: any) => ({ label: o.label, content: o.content, is_correct: o.is_correct })) : undefined,
        statements: q.type === 'tf' ? sm.get(q.id)!.map((s: any) => ({ label: s.label, content: s.content, is_true: s.is_true, explanation: s.explanation })) : undefined,
      },
    }));
  return pickVersions(items, lastUsed) as (PoolItem & { type: string; versions: number })[];
}

async function currentSqlTasks(sqlx: Tx | ReturnType<typeof db>, setIds: number[]) {
  const tasks = await sqlx`select st.id, st.code, st.title, st.prompt, st.skill, st.level, st.reference_sql, st.order_matters, st.order_keys, st.database_set_id, st.version, st.topic_id
    from sql_tasks st join database_sets ds on ds.id = st.database_set_id
    where st.status = 'active' and st.verified and ds.status = 'active' ${setIds.length ? sqlx`and st.database_set_id = any(${setIds})` : sqlx``}`;
  const ids = tasks.map((t) => t.id);
  const extra = ids.length ? await sqlx`select sql_task_id, name, seed_sql from sql_test_cases where sql_task_id = any(${ids})` : [];
  return tasks.map((t) => ({
    source_id: t.id, topic_id: t.topic_id, level: t.level, skill: t.skill, database_set_id: t.database_set_id,
    snapshot: { code: t.code, title: t.title, prompt: t.prompt, skill: t.skill, level: t.level, reference_sql: t.reference_sql, order_matters: t.order_matters, order_keys: t.order_keys, database_set_id: t.database_set_id, version: t.version,
      extra_cases: extra.filter((e) => e.sql_task_id === t.id).map((e) => ({ name: e.name, seed: e.seed_sql })) },
  })) as PoolItem[];
}

export interface Feasibility { ok: boolean; problems: string[]; info: string[]; eligibleSetIds: number[] }

export async function checkFeasibility(cfg: { matrix: Matrix; allowed_database_set_ids: number[]; mcq_points: number; tf_points: number; sql_points: number }, totalPoints: number): Promise<Feasibility> {
  const problems: string[] = []; const info: string[] = [];
  const m = cfg.matrix;
  const nM = countOf(m.mcq), nT = countOf(m.tf), nS = m.sql.slots.length;
  if (!nM && !nT && !nS) problems.push('Đề thi chưa có câu hỏi nào. Hãy thiết lập ít nhất một phần.');
  const pts = [['trắc nghiệm', nM, cfg.mcq_points], ['đúng/sai', nT, cfg.tf_points], ['SQL', nS, cfg.sql_points]] as const;
  for (const [name, n, p] of pts) {
    if (n > 0 && !(p > 0)) problems.push(`Phần ${name} có ${n} câu nhưng chưa đặt điểm tối đa.`);
    if (n === 0 && p > 0) problems.push(`Phần ${name} không có câu hỏi nhưng lại có điểm ${p}.`);
  }
  const sum = round(Number(cfg.mcq_points) + Number(cfg.tf_points) + Number(cfg.sql_points), 3);
  if (Math.abs(sum - totalPoints) > 0.001) problems.push(`Tổng điểm các phần (${sum}) chưa bằng tổng điểm bài kiểm tra (${totalPoints}).`);
  const topics = new Map((await db()`select id, name from topics`).map((t) => [t.id, t.name]));
  const describe = (r: MatrixRow) => `${r.topicIds.length ? r.topicIds.map((t) => topics.get(t) || `#${t}`).join(', ') : 'mọi chủ đề'}${r.level ? ' – ' + LEVEL_LABEL[r.level] : ''}`;
  const bank = await currentBank(db(), [...(nM ? ['mcq' as const] : []), ...(nT ? ['tf' as const] : [])]);
  for (const [type, rows, name] of [['mcq', m.mcq, 'trắc nghiệm'], ['tf', m.tf, 'đúng/sai']] as const) {
    if (!rows.length) continue;
    const items = bank.filter((b: any) => b.type === type);
    const { shortages } = allocateRows(rows, items, new Map());
    for (const s of shortages) problems.push(`Thiếu câu ${name} [${describe(s.row)}]: cần ${s.need}, ngân hàng chỉ còn ${s.have} câu phù hợp (sau khi trừ các câu đã dùng cho hàng khác của ma trận).`);
    const pool = items.filter((it) => rows.some((r) => rowMatches(r, it)));
    const multi = pool.filter((it: any) => it.versions > 1).length;
    info.push(`Phần ${name}: ${countOf(rows)} câu/đề, kho phù hợp ${pool.length} câu.${multi ? ` ${multi} câu có nhiều phiên bản, đề sẽ lấy phiên bản chưa ra hoặc ra lâu nhất.` : ''}`);
  }
  const eligibleSetIds: number[] = [];
  if (nS) {
    const tasks = await currentSqlTasks(db(), cfg.allowed_database_set_ids);
    const sets = await db()`select id, name from database_sets where status = 'active' ${cfg.allowed_database_set_ids.length ? db()`and id = any(${cfg.allowed_database_set_ids})` : db()``}`;
    const missAll = new Map<string, number>();
    for (const s of sets) {
      const { missing } = allocateSlots(m.sql.slots, tasks.filter((t) => t.database_set_id === s.id), new Map());
      if (!missing.length) eligibleSetIds.push(s.id);
      else for (const x of missing) missAll.set(SLOT_LABEL[x], (missAll.get(SLOT_LABEL[x]) || 0) + 1);
    }
    if (!sets.length) problems.push('Chưa chọn bộ CSDL nào đang hoạt động cho phần SQL.');
    else if (!eligibleSetIds.length) problems.push(`Không có bộ CSDL nào đủ câu SQL đã kiểm chứng cho cấu trúc yêu cầu. Thiếu dạng: ${[...missAll.keys()].join(', ')}.`);
    else info.push(`Phần SQL: ${nS} câu/đề, ${eligibleSetIds.length}/${sets.length} bộ CSDL đáp ứng đủ cấu trúc.`);
  }
  return { ok: problems.length === 0, problems, info, eligibleSetIds };
}

/** Phát hành đề: kiểm tra ma trận và chụp ảnh ngân hàng câu hỏi vào exam_pool_items. */
export async function releaseExam(examId: string) {
  const [e] = await db()`select e.*, c.* from exams e join exam_configs c on c.exam_id = e.id where e.id = ${examId}`;
  if (!e) throw new HttpError(404, 'Không tìm thấy bài kiểm tra.');
  if (e.status !== 'draft') throw new HttpError(400, 'Bài kiểm tra đã được phát hành.');
  if (e.open_at && e.close_at && e.close_at <= e.open_at) throw new HttpError(400, 'Giờ đóng đề phải sau giờ mở đề.');
  const cls = await db()`select c.name, coalesce(ec.open_at, ${e.open_at}::timestamptz) as o, coalesce(ec.close_at, ${e.close_at}::timestamptz) as c
    from exam_classes ec join classes c on c.id = ec.class_id where ec.exam_id = ${examId}`;
  if (!cls.length) throw new HttpError(400, 'Cần chọn ít nhất một lớp được tham gia.');
  const noTime = cls.filter((r) => !r.o || !r.c || r.c <= r.o).map((r) => r.name);
  if (noTime.length) throw new HttpError(400, `Cần đặt giờ mở và giờ đóng hợp lệ (giờ chung hoặc giờ riêng) cho lớp: ${noTime.join(', ')}.`);
  const matrix = normalizeMatrix(e.matrix);
  const feas = await checkFeasibility({ matrix, allowed_database_set_ids: e.allowed_database_set_ids, mcq_points: e.mcq_points, tf_points: e.tf_points, sql_points: e.sql_points }, Number(e.total_points));
  if (!feas.ok) throw new HttpError(400, 'Ngân hàng chưa đáp ứng ma trận đề. Vui lòng điều chỉnh trước khi phát hành.', feas);
  await db().begin(async (tx) => {
    await tx`delete from exam_pool_items where exam_id = ${examId}`;
    await tx`delete from exam_db_snapshots where exam_id = ${examId}`;
    const types = [...(countOf(matrix.mcq) ? ['mcq' as const] : []), ...(countOf(matrix.tf) ? ['tf' as const] : [])];
    const bank = await currentBank(tx, types);
    const keep = bank.filter((b: any) => (b.type === 'mcq' ? matrix.mcq : matrix.tf).some((r) => rowMatches(r, b)));
    for (const b of keep as any[]) {
      await tx`insert into exam_pool_items(exam_id, item_type, source_id, topic_id, level, difficulty, snapshot) values (${examId}, ${b.type}, ${b.source_id}, ${b.topic_id}, ${b.level}, ${b.snapshot.difficulty}, ${tx.json(b.snapshot)})`;
    }
    if (matrix.sql.slots.length) {
      const tasks = (await currentSqlTasks(tx, feas.eligibleSetIds)).filter((t) => matrix.sql.slots.some((s) => SLOT_SKILLS[s].includes(t.skill as Skill)));
      for (const t of tasks) await tx`insert into exam_pool_items(exam_id, item_type, source_id, topic_id, level, skill, database_set_id, snapshot) values (${examId}, 'sql', ${t.source_id}, ${t.topic_id}, ${t.level}, ${t.skill!}, ${t.database_set_id!}, ${tx.json(t.snapshot)})`;
      for (const sid of feas.eligibleSetIds) {
        const snap = await loadSetSnapshot(sid);
        await tx`insert into exam_db_snapshots(exam_id, database_set_id, snapshot) values (${examId}, ${sid}, ${tx.json(snap as any)})`;
      }
    }
    await tx`update exams set status = 'released', released_at = now(), updated_at = now() where id = ${examId}`;
  });
  return feas;
}

// ---------- sinh đề cho học sinh ----------
export async function generateAttempt(tx: Tx, exam: any, cfg: any, userId: string, attemptNo: number) {
  const matrix = normalizeMatrix(cfg.matrix);
  // Kho câu của đề đã "đóng băng" khi phát hành nên đọc trước khi khóa, để thời gian giữ khóa ngắn nhất.
  const pool = (await tx`select item_type, source_id, topic_id, level, skill, database_set_id, snapshot from exam_pool_items where exam_id = ${exam.id}`) as any[];
  // Khóa theo đề: giữ thống kê dùng câu và mã đề nhất quán khi nhiều học sinh bắt đầu cùng lúc.
  await tx`select pg_advisory_xact_lock(hashtext(${'exam:' + exam.id}))`;
  const usageRows = await tx`select aq.source_id, count(*)::int as n from attempt_questions aq join exam_attempts a on a.id = aq.attempt_id where a.exam_id = ${exam.id} group by aq.source_id`;
  const usage = new Map<string, number>(usageRows.map((r) => [r.source_id, r.n]));
  const [{ n: attemptsSoFar }] = await tx`select count(*)::int as n from exam_attempts where exam_id = ${exam.id}`;
  const variant = String(101 + attemptsSoFar);
  const now = new Date();
  let deadline = new Date(now.getTime() + exam.duration_minutes * 60_000);
  if (exam.close_at && deadline > exam.close_at) deadline = exam.close_at;

  const mcqPick = allocateRows(matrix.mcq, pool.filter((p) => p.item_type === 'mcq'), usage);
  const tfPick = allocateRows(matrix.tf, pool.filter((p) => p.item_type === 'tf'), usage);
  if (mcqPick.shortages.length || tfPick.shortages.length) throw new HttpError(500, 'Không đủ câu hỏi để sinh đề. Vui lòng báo giáo viên.');

  let setId: number | null = null;
  let sqlPicked: PoolItem[] = [];
  if (matrix.sql.slots.length) {
    const sets = (await tx`select database_set_id from exam_db_snapshots where exam_id = ${exam.id}`).map((r) => r.database_set_id as number);
    const setUse = await tx`select database_set_id, count(*)::int as n from exam_attempts where exam_id = ${exam.id} and database_set_id is not null group by database_set_id`;
    const su = new Map<number, number>(setUse.map((r) => [r.database_set_id, r.n]));
    const order = sets.map((s) => ({ s, u: su.get(s) || 0, r: randomInt(0, 1 << 30) })).sort((a, b) => a.u - b.u || a.r - b.r);
    for (const { s } of order) {
      const r = allocateSlots(matrix.sql.slots, pool.filter((p) => p.item_type === 'sql' && p.database_set_id === s), usage);
      if (!r.missing.length) { setId = s; sqlPicked = r.picked as PoolItem[]; break; }
    }
    if (setId === null) throw new HttpError(500, 'Không đủ câu SQL để sinh đề. Vui lòng báo giáo viên.');
  }

  const [att] = await tx`insert into exam_attempts(exam_id, user_id, attempt_no, variant_code, deadline_at, database_set_id, started_at, last_seen_at)
    values (${exam.id}, ${userId}, ${attemptNo}, ${variant}, ${deadline}, ${setId}, ${now}, ${now}) returning *`;

  const nM = countOf(matrix.mcq), nT = countOf(matrix.tf), nS = matrix.sql.slots.length;
  const ptM = nM ? Number(cfg.mcq_points) / nM : 0, ptT = nT ? Number(cfg.tf_points) / nT : 0, ptS = nS ? Number(cfg.sql_points) / nS : 0;
  let mcqList = mcqPick.picked.flat(); let tfList = tfPick.picked.flat();
  if (cfg.shuffle_questions) { mcqList = shuffle(mcqList); tfList = shuffle(tfList); }
  const rows: any[] = [];
  mcqList.forEach((p, i) => {
    let opts = p.snapshot.options.map((o: any) => ({ id: o.label, text: o.content }));
    if (cfg.shuffle_options) opts = shuffle(opts);
    rows.push({ section: 'mcq', position: i + 1, source_id: p.source_id, points: ptM, snapshot: p.snapshot, display: { content: p.snapshot.content, options: opts } });
  });
  tfList.forEach((p, i) => {
    // Đảo thứ tự nhận định rồi gắn lại nhãn a–d ngay trong bản chụp, để chấm bài và xem lại đều khớp với đề của học sinh.
    const statements = cfg.shuffle_options ? shuffle(p.snapshot.statements as any[]).map((s, k) => ({ ...s, label: 'abcd'[k] })) : p.snapshot.statements;
    rows.push({ section: 'tf', position: i + 1, source_id: p.source_id, points: ptT, snapshot: { ...p.snapshot, statements }, display: { content: p.snapshot.content, statements: statements.map((s: any) => ({ id: s.label, text: s.content })) } });
  });
  sqlPicked.forEach((p, i) => {
    rows.push({ section: 'sql', position: i + 1, source_id: p.source_id, points: ptS, snapshot: p.snapshot, display: { title: p.snapshot.title, prompt: p.snapshot.prompt, skill: p.snapshot.skill } });
  });
  // Một câu lệnh cho toàn bộ câu hỏi (thay vì từng câu) để giảm số vòng gọi tới CSDL.
  if (rows.length) {
    await tx`insert into attempt_questions ${tx(rows.map((r) => ({
      attempt_id: att.id, section: r.section, position: r.position, source_id: r.source_id, points: r.points, snapshot: tx.json(r.snapshot), display: tx.json(r.display),
    })))}`;
  }
  return att;
}

// ---------- chấm bài ----------
const LADDER = [0, 0.1, 0.25, 0.5, 1];

export async function gradeAttempt(attemptId: string) {
  const [att] = await db()`select a.*, c.tf_scoring, c.sql_scoring from exam_attempts a join exam_configs c on c.exam_id = a.exam_id where a.id = ${attemptId}`;
  if (!att) throw new HttpError(404, 'Không tìm thấy lượt thi.');
  const aqs = await db()`select aq.*, sa.answer, ss.sql from attempt_questions aq
    left join student_answers sa on sa.attempt_question_id = aq.id left join sql_submissions ss on ss.attempt_question_id = aq.id
    where aq.attempt_id = ${attemptId} order by section, position`;
  let dbSnap: any = null;
  if (aqs.some((q) => q.section === 'sql') && att.database_set_id) {
    const [s] = await db()`select snapshot from exam_db_snapshots where exam_id = ${att.exam_id} and database_set_id = ${att.database_set_id}`;
    dbSnap = s?.snapshot;
  }
  const sec: Record<string, number> = { mcq: 0, tf: 0, sql: 0 };
  const results: any[] = [];
  for (const q of aqs) {
    const pts = Number(q.points);
    let score = 0, correct = false, detail: any = {};
    if (q.section === 'mcq') {
      const right = q.snapshot.options.find((o: any) => o.is_correct)?.label;
      const ans = q.answer?.choice ?? null;
      correct = ans !== null && ans === right; score = correct ? pts : 0;
      detail = { answer: ans, correct: right };
    } else if (q.section === 'tf') {
      const ans = q.answer?.statements || {};
      const per = q.snapshot.statements.map((s: any) => ({ id: s.label, answer: ans[s.label] ?? null, correct: s.is_true, ok: ans[s.label] === s.is_true }));
      const k = per.filter((p: any) => p.ok).length;
      score = att.tf_scoring === 'ladder' ? pts * LADDER[k] : pts * (k / 4);
      correct = k === 4; detail = { statements: per, correctCount: k };
    } else {
      const sql = (q.sql || '').trim();
      if (!sql) { detail = { error: 'Không có câu trả lời.', passed: 0, total: dbSnap?.datasets?.length || 0 }; }
      else if (!dbSnap) { detail = { error: 'Thiếu dữ liệu bộ CSDL của đề.' }; }
      else {
        const datasets = [...dbSnap.datasets, ...(q.snapshot.extra_cases || []).map((c: any) => ({ name: c.name, seed: c.seed, isPublic: false }))];
        const r = await gradeSql({ skill: q.snapshot.skill, schema: dbSnap.schema, referenceSql: q.snapshot.reference_sql, orderMatters: q.snapshot.order_matters, orderKeys: q.snapshot.order_keys }, datasets, sql);
        correct = r.ok;
        score = att.sql_scoring === 'all_tests' ? (r.ok ? pts : 0) : pts * r.fraction;
        detail = { passed: r.passed, total: r.total, error: r.error, tests: r.tests };
      }
    }
    score = round(score, 5);
    sec[q.section] += score;
    results.push({ attempt_question_id: q.id, attempt_id: attemptId, score, max_score: pts, is_correct: correct, detail: db().json(detail) });
  }
  if (results.length) {
    await db()`insert into grading_results ${db()(results)}
      on conflict (attempt_question_id) do update set score = excluded.score, max_score = excluded.max_score, is_correct = excluded.is_correct, detail = excluded.detail, graded_at = now()`;
  }
  const raw = round(sec.mcq + sec.tf + sec.sql, 3);
  await db()`update exam_attempts set mcq_score = ${round(sec.mcq, 3)}, tf_score = ${round(sec.tf, 3)}, sql_score = ${round(sec.sql, 3)}, raw_score = ${raw}, graded_at = now() where id = ${attemptId}`;
  return recomputeFinal(attemptId);
}

export async function recomputeFinal(attemptId: string) {
  const [a] = await db()`update exam_attempts set final_score = greatest(0, round((coalesce(raw_score, 0) * (1 - penalty_rate) + manual_adjustment)::numeric, 2))
    where id = ${attemptId} returning *`;
  return a;
}

/** Nộp bài (một lần duy nhất). Trả về null nếu lượt thi đã được nộp trước đó. */
export async function finalizeAttempt(attemptId: string, type: 'manual' | 'timeout' | 'violation' | 'teacher', status: 'submitted' | 'locked' = 'submitted') {
  const [a] = await db()`update exam_attempts set status = ${status}, submitted_at = now(), submit_type = ${type}
    where id = ${attemptId} and status = 'in_progress' returning id`;
  if (!a) return null;
  try { await gradeAttempt(attemptId); } catch (e) { console.error('grade failed', attemptId, e); }
  return a;
}

/** Tự động nộp các lượt thi đã hết giờ (gọi định kỳ hoặc khi có truy cập). */
export async function sweepExpired(examId?: string) {
  const rows = await db()`select id from exam_attempts where status = 'in_progress' and deadline_at + interval '20 seconds' < now() ${examId ? db()`and exam_id = ${examId}` : db()``} limit 50`;
  for (const r of rows) await finalizeAttempt(r.id, 'timeout');
  // chấm lại các bài đã nộp nhưng chưa chấm xong (ví dụ do sự cố)
  const ung = await db()`select id from exam_attempts where status <> 'in_progress' and graded_at is null and submitted_at < now() - interval '30 seconds' ${examId ? db()`and exam_id = ${examId}` : db()``} limit 20`;
  for (const r of ung) { try { await gradeAttempt(r.id); } catch (e) { console.error(e); } }
  return rows.length;
}

/** Quy định cho lần rời trang thứ n. `steps` là mức trừ từng lần của đề (xem stepsOf); lần cuối là lần khóa bài. */
export function ruleFor(n: number, steps: number[]) {
  const max = steps.length;
  if (n <= 0) return { n, rate: 0, action: 'none', lock: false, message: '' };
  if (n >= max) return { n, rate: steps[max - 1], action: 'auto_submit', lock: true, message: `Bài thi đã bị kết thúc vì vi phạm quy chế (rời khỏi trang thi lần thứ ${n}). Phần bài đã làm sẽ được chấm và giữ mức khấu trừ theo quy định.` };
  const rate = steps[n - 1], next = steps[n];
  const now = rate > 0 ? `Bài thi bị trừ ${pct(rate)} tổng số điểm.` : 'Đây là cảnh báo, chưa trừ điểm.';
  const then = n + 1 >= max ? ` Nếu rời trang lần thứ ${max}, bài thi sẽ tự động kết thúc và bị khóa.`
    : next > rate ? ` Nếu rời trang lần thứ ${n + 1}, bài thi sẽ bị trừ ${pct(next)} tổng số điểm.` : '';
  return { n, rate, action: rate > 0 ? `penalty_${Math.round(rate * 100)}` : 'warning', lock: false, message: `Bạn đã rời khỏi trang thi lần thứ ${n}. ${now}${then}` };
}

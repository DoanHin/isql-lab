import { db } from '../db.js';
import { route, HttpError, int, str, uuid, isUuid } from '../http.js';
import { gradeSql, runPublic, MODIFY_SKILLS } from '../sql/grader.js';
import { loadSetSnapshot, publicTables, taskDatasets } from '../sql/sets.js';
import { getSetting, rateLimit, shuffle, SKILL_LABEL, PRACTICE_DEFAULT, type PracticeSettings } from '../util.js';

const practiceSettings = async () => ({ ...PRACTICE_DEFAULT, ...(await getSetting<Partial<PracticeSettings>>('practice', PRACTICE_DEFAULT)) });

/** Bộ CSDL học sinh được phép thực hành: giáo viên phải mở. Giáo viên xem thử thì luôn được. */
async function assertSetOpen(setId: number, user: { role: string }) {
  if (user.role === 'admin') return;
  const [s] = await db()`select status, practice_open from database_sets where id = ${setId}`;
  if (!s || s.status !== 'active' || !s.practice_open) throw new HttpError(403, 'Giáo viên chưa mở bộ CSDL này để thực hành.');
}

route('GET', '/practice/settings', 'student', async () => {
  const p = await practiceSettings();
  const [{ n }] = await db()`select count(*)::int as n from database_sets where status = 'active' and practice_open`;
  return { ...p, sql_open_sets: n };
});

route('GET', '/practice/topics', 'student', async () => {
  return db()`select t.id, t.code, t.name, t.description, t.chapter,
    (select count(*)::int from questions q where q.topic_id = t.id and q.type = 'mcq' and q.status = 'active' and to_jsonb(q)->>'variant_of' is null) as mcq_count,
    (select count(*)::int from questions q where q.topic_id = t.id and q.type = 'tf' and q.status = 'active' and to_jsonb(q)->>'variant_of' is null) as tf_count
    from topics t where t.is_active order by t.sort_order, t.id`;
});

// ---------- trắc nghiệm & đúng/sai ----------
route('POST', '/practice/start', 'student', async (ctx) => {
  const kind = ctx.body?.kind === 'tf' ? 'tf' : 'mcq';
  const topicIds: number[] = Array.isArray(ctx.body?.topicIds) ? ctx.body.topicIds.map(Number).filter((x: number) => Number.isInteger(x)) : [];
  const level = ['NB', 'TH', 'VD'].includes(ctx.body?.level) ? ctx.body.level : null;
  const ps = await practiceSettings();
  if (ctx.user!.role !== 'admin' && !(kind === 'mcq' ? ps.mcq_open : ps.tf_open)) throw new HttpError(403, 'Giáo viên chưa mở phần luyện tập này.');
  // Số câu mỗi lượt do giáo viên quy định (mặc định 20 câu trắc nghiệm, 5 câu đúng/sai), lấy ngẫu nhiên.
  const count = kind === 'mcq' ? ps.mcq_count : ps.tf_count;
  await rateLimit(`practice:${ctx.user!.id}`, 30, 60);
  // ưu tiên câu học sinh chưa làm, sau đó ngẫu nhiên
  const rows = await db()`
    select q.id, q.code, q.content, q.level, t.name as topic_name,
      (select count(*) from practice_answers pa where pa.question_id = q.id and pa.user_id = ${ctx.user!.id}) as seen
    from questions q join topics t on t.id = q.topic_id
    where q.type = ${kind} and q.status = 'active' and t.is_active and to_jsonb(q)->>'variant_of' is null
      ${topicIds.length ? db()`and q.topic_id = any(${topicIds})` : db()``}
      ${level ? db()`and q.level = ${level}` : db()``}
    order by seen asc, random() limit ${count}`;
  if (!rows.length) throw new HttpError(400, 'Không có câu hỏi phù hợp với lựa chọn. Hãy chọn chủ đề hoặc mức độ khác.');
  const ids = rows.map((r) => r.id);
  const items = shuffle(rows);
  const [s] = await db()`insert into practice_sessions(user_id, kind, topic_ids, level, total, items) values (${ctx.user!.id}, ${kind}, ${topicIds}, ${level}, ${items.length}, ${db().json(items.map((i) => i.id))}) returning id`;
  let extra: any[] = [];
  if (kind === 'mcq') extra = await db()`select question_id, label, content from question_options where question_id = any(${ids}) order by label`;
  else extra = await db()`select question_id, label, content from true_false_statements where question_id = any(${ids}) order by label`;
  return {
    sessionId: s.id, kind,
    questions: items.map((q) => ({
      id: q.id, code: q.code, content: q.content, level: q.level, topic_name: q.topic_name,
      [kind === 'mcq' ? 'options' : 'statements']: extra.filter((o) => o.question_id === q.id).map((o) => ({ id: o.label, text: o.content })),
    })),
  };
});

async function ownSession(id: string, userId: string) {
  if (!isUuid(id)) throw new HttpError(400, 'Mã phiên luyện tập không hợp lệ.');
  const [s] = await db()`select * from practice_sessions where id = ${id} and user_id = ${userId}`;
  if (!s) throw new HttpError(404, 'Không tìm thấy phiên luyện tập.');
  return s;
}

route('POST', '/practice/sessions/:id/answer', 'student', async (ctx) => {
  const s = await ownSession(ctx.params.id, ctx.user!.id);
  if (s.completed) throw new HttpError(400, 'Phiên luyện tập đã kết thúc.');
  const qid = uuid(ctx.body?.questionId, 'Mã câu hỏi');
  if (!(s.items as string[]).includes(qid)) throw new HttpError(400, 'Câu hỏi không thuộc phiên luyện tập này.');
  const [dup] = await db()`select 1 from practice_answers where session_id = ${s.id} and question_id = ${qid}`;
  if (dup) throw new HttpError(400, 'Bạn đã trả lời câu này.');
  const [q] = await db()`select id, type, explanation from questions where id = ${qid}`;
  if (q.type === 'mcq') {
    const choice = ['A', 'B', 'C', 'D'].includes(ctx.body?.choice) ? ctx.body.choice : null;
    const [right] = await db()`select label from question_options where question_id = ${qid} and is_correct`;
    const ok = choice === right.label;
    await db()`insert into practice_answers(user_id, session_id, question_id, answer, score, is_correct) values (${ctx.user!.id}, ${s.id}, ${qid}, ${db().json({ choice })}, ${ok ? 1 : 0}, ${ok})`;
    return { correct: ok, correctChoice: right.label, explanation: q.explanation };
  }
  const ans = ctx.body?.statements || {};
  const sts = await db()`select label, is_true, explanation from true_false_statements where question_id = ${qid} order by label`;
  const per = sts.map((x) => ({ id: x.label, answer: typeof ans[x.label] === 'boolean' ? ans[x.label] : null, correct: x.is_true, ok: ans[x.label] === x.is_true, explanation: x.explanation }));
  const k = per.filter((p) => p.ok).length;
  await db()`insert into practice_answers(user_id, session_id, question_id, answer, score, is_correct) values (${ctx.user!.id}, ${s.id}, ${qid}, ${db().json({ statements: ans })}, ${k / 4}, ${k === 4})`;
  return { correct: k === 4, correctCount: k, statements: per };
});

route('POST', '/practice/sessions/:id/finish', 'student', async (ctx) => {
  const s = await ownSession(ctx.params.id, ctx.user!.id);
  const [r] = await db()`select count(*)::int as answered, coalesce(sum(score), 0) as score, count(*) filter (where is_correct)::int as correct from practice_answers where session_id = ${s.id}`;
  await db()`update practice_sessions set completed = true, finished_at = coalesce(finished_at, now()), correct = ${r.score} where id = ${s.id}`;
  return { total: s.total, answered: r.answered, correct: r.correct, score: Number(r.score) };
});

// ---------- thực hành SQL ----------
route('GET', '/practice/sql/sets', 'student', async (ctx) => {
  return db()`select ds.id, ds.code, ds.name, ds.description, ds.diagram,
    (select count(*)::int from sql_tasks t where t.database_set_id = ds.id and t.status = 'active') as task_count,
    (select count(distinct pa.sql_task_id)::int from practice_answers pa join sql_tasks t on t.id = pa.sql_task_id where t.database_set_id = ds.id and pa.user_id = ${ctx.user!.id} and pa.is_correct) as solved
    from database_sets ds where ds.status = 'active' ${ctx.user!.role === 'admin' ? db()`` : db()`and ds.practice_open`} order by ds.id`;
});

route('GET', '/practice/sql/sets/:id', 'student', async (ctx) => {
  const id = int(ctx.params.id, 'Mã bộ CSDL');
  await assertSetOpen(id, ctx.user!);
  const snap = await loadSetSnapshot(id);
  const pub = snap.datasets.find((d) => d.isPublic);
  if (!pub) throw new HttpError(500, 'Bộ CSDL thiếu dữ liệu công khai.');
  const tasks = await db()`select t.id, t.code, t.title, t.prompt, t.skill, t.level, t.sort_order,
      exists (select 1 from practice_answers pa where pa.sql_task_id = t.id and pa.user_id = ${ctx.user!.id} and pa.is_correct) as solved,
      (select count(*)::int from practice_answers pa where pa.sql_task_id = t.id and pa.user_id = ${ctx.user!.id}) as tries,
      (select sql from practice_answers pa where pa.sql_task_id = t.id and pa.user_id = ${ctx.user!.id} order by created_at desc limit 1) as last_sql
    from sql_tasks t where t.database_set_id = ${id} and t.status = 'active' order by t.sort_order, t.code`;
  return {
    id: snap.id, code: snap.code, name: snap.name, description: snap.description, diagram: snap.diagram, schema_sql: snap.schema,
    tables: await publicTables(snap.schema, pub.seed),
    tasks: tasks.map((t) => ({ ...t, skill_label: SKILL_LABEL[t.skill] })),
    hidden_tests: snap.datasets.filter((d) => !d.isPublic).length,
  };
});

route('POST', '/practice/sql/run', 'student', async (ctx) => {
  const setId = int(ctx.body?.setId, 'Mã bộ CSDL');
  const sql = str(ctx.body?.sql, 'Câu lệnh SQL', { max: 5000 });
  const limit = Number(process.env.SQL_RATE_LIMIT_PER_MINUTE || 30);
  await assertSetOpen(setId, ctx.user!);
  await rateLimit(`sqlrun:${ctx.user!.id}`, limit, 60, 'Bạn chạy SQL quá nhiều lần trong một phút. Vui lòng chờ giây lát.');
  const snap = await loadSetSnapshot(setId);
  const pub = snap.datasets.find((d) => d.isPublic)!;
  return runPublic(snap.schema, pub.seed, sql);
});

route('POST', '/practice/sql/check', 'student', async (ctx) => {
  const taskId = uuid(ctx.body?.taskId, 'Mã bài tập');
  const sql = str(ctx.body?.sql, 'Câu lệnh SQL', { max: 5000 });
  const limit = Number(process.env.SQL_RATE_LIMIT_PER_MINUTE || 30);
  await rateLimit(`sqlrun:${ctx.user!.id}`, limit, 60, 'Bạn chạy SQL quá nhiều lần trong một phút. Vui lòng chờ giây lát.');
  const [t] = await db()`select * from sql_tasks where id = ${taskId} and status = 'active'`;
  if (!t) throw new HttpError(404, 'Không tìm thấy bài tập.');
  await assertSetOpen(t.database_set_id, ctx.user!);
  const snap = await loadSetSnapshot(t.database_set_id);
  const datasets = await taskDatasets(snap, t.id);
  const r = await gradeSql({ skill: t.skill, schema: snap.schema, referenceSql: t.reference_sql, orderMatters: t.order_matters, orderKeys: t.order_keys }, datasets, sql);
  await db()`insert into practice_answers(user_id, sql_task_id, sql, score, is_correct) values (${ctx.user!.id}, ${t.id}, ${sql}, ${r.fraction}, ${r.ok})`;
  // Trong luyện tập: hiển thị chi tiết test công khai, test ẩn chỉ báo đạt/chưa đạt
  return {
    ok: r.ok, passed: r.passed, total: r.total, error: r.error,
    tests: r.tests.map((x) => ({ name: x.name, isPublic: x.isPublic, ok: x.ok, message: x.isPublic || x.ok ? x.message : 'Chưa đạt trên bộ dữ liệu ẩn – câu lệnh có thể chỉ đúng với dữ liệu mẫu, hãy kiểm tra lại điều kiện tổng quát.' })),
    isModify: MODIFY_SKILLS.includes(t.skill),
  };
});

route('GET', '/practice/sql/tasks/:id/solution', 'student', async (ctx) => {
  const taskId = uuid(ctx.params.id, 'Mã bài tập');
  const [t] = await db()`select reference_sql, status, database_set_id from sql_tasks where id = ${taskId}`;
  if (!t || t.status !== 'active') throw new HttpError(404, 'Không tìm thấy bài tập.');
  await assertSetOpen(t.database_set_id, ctx.user!);
  const policy = await getSetting<{ mode: string; attempts?: number }>('solution_policy', { mode: 'after_attempts', attempts: 1 });
  if (ctx.user!.role !== 'admin') {
    const [r] = await db()`select count(*)::int as tries, bool_or(is_correct) as solved from practice_answers where user_id = ${ctx.user!.id} and sql_task_id = ${taskId}`;
    if (policy.mode === 'never') throw new HttpError(403, 'Giáo viên không cho phép xem lời giải.');
    if (policy.mode === 'after_correct' && !r.solved) throw new HttpError(403, 'Bạn cần làm đúng bài này trước khi xem lời giải.');
    if (policy.mode === 'after_attempts' && r.tries < (policy.attempts || 1)) throw new HttpError(403, `Bạn cần bấm "Kiểm tra đáp án" ít nhất ${policy.attempts || 1} lần trước khi xem lời giải.`);
  }
  return { sql: t.reference_sql };
});

route('GET', '/practice/solution-policy', 'student', async () => getSetting('solution_policy', { mode: 'after_attempts', attempts: 1 }));

// ---------- trang chủ học sinh & kết quả ----------
route('GET', '/student/home', 'student', async (ctx) => {
  const uid = ctx.user!.id;
  const [p] = await db()`select
      (select count(*)::int from practice_sessions where user_id = ${uid} and completed) as sessions,
      (select count(*)::int from practice_answers where user_id = ${uid} and question_id is not null) as answered,
      (select count(*)::int from practice_answers where user_id = ${uid} and question_id is not null and is_correct) as correct,
      (select count(distinct sql_task_id)::int from practice_answers where user_id = ${uid} and is_correct and sql_task_id is not null) as sql_solved,
      (select count(*)::int from practice_answers where user_id = ${uid} and sql_task_id is not null) as sql_checks,
      (select count(*)::int from sql_tasks st join database_sets ds on ds.id = st.database_set_id where st.status = 'active' and ds.status = 'active' and ds.practice_open) as sql_total,
      (select count(*)::int from questions q join topics t on t.id = q.topic_id where q.status = 'active' and t.is_active and to_jsonb(q)->>'variant_of' is null) as q_total,
      (select count(distinct question_id)::int from practice_answers where user_id = ${uid} and question_id is not null) as q_done`;
  const exams = await db()`select e.title, a.final_score, e.total_points, a.submitted_at from exam_attempts a join exams e on e.id = a.exam_id
    where a.user_id = ${uid} and a.status <> 'in_progress' and e.results_published order by a.submitted_at desc limit 5`;
  const completion = (p.q_total + p.sql_total) ? (p.q_done + p.sql_solved) / (p.q_total + p.sql_total) : 0;
  return { ...p, completion, exams };
});

route('GET', '/student/results', 'student', async (ctx) => {
  const uid = ctx.user!.id;
  const sessions = await db()`select id, kind, total, correct, completed, started_at, finished_at from practice_sessions where user_id = ${uid} order by started_at desc limit 50`;
  const byTopic = await db()`select t.name, count(*)::int as answered, count(*) filter (where pa.is_correct)::int as correct
    from practice_answers pa join questions q on q.id = pa.question_id join topics t on t.id = q.topic_id where pa.user_id = ${uid} group by t.name, t.sort_order order by t.sort_order`;
  const exams = await db()`select a.id, e.title, a.variant_code, a.status, a.submit_type, a.submitted_at, a.violation_count, e.results_published, c.show_score_after_submit,
      case when e.results_published or c.show_score_after_submit then a.final_score end as final_score, e.total_points
    from exam_attempts a join exams e on e.id = a.exam_id join exam_configs c on c.exam_id = e.id where a.user_id = ${uid} and a.status <> 'in_progress' order by a.submitted_at desc`;
  return { sessions, byTopic, exams };
});

/**
 * Nạp dữ liệu ban đầu: chủ đề, ngân hàng câu hỏi, 20 bộ CSDL thực hành + câu hỏi SQL.
 * Chạy lại an toàn: chỉ thêm những mục chưa có (theo mã), KHÔNG ghi đè chỉnh sửa của giáo viên.
 *   npm run db:seed
 */
const TASK_TITLE: Record<string, string> = { select: 'Truy vấn dữ liệu', where: 'Lọc dữ liệu với WHERE', where_combo: 'Lọc với điều kiện kết hợp', order_by: 'Sắp xếp kết quả', join: 'Kết nối bảng với INNER JOIN', insert: 'Thêm bản ghi mới', update: 'Cập nhật dữ liệu', delete: 'Xóa dữ liệu' };
import './env.js';
import { db, closeDb } from '../server/db.js';
import { TOPICS } from '../content/questions/topics.js';
import { LESSONS, lessonOf } from '../content/questions/lessons.js';
import { ALL_MCQ, ALL_TF, ALL_VARIANTS } from '../content/questions/index.js';
import { ALL_DATABASES } from '../content/databases/index.js';
import { buildDatasets, diagram, schemaSql, type DbDef, type TaskDef } from '../content/lib/dbdef.js';
import { verifyReference, type Dataset, type Skill } from '../server/sql/grader.js';
import { loadSetSnapshot } from '../server/sql/sets.js';
import { shutdownSandbox } from '../server/sql/sandbox.js';

const sql = db();
const LABELS = ['A', 'B', 'C', 'D'] as const;
const TF_LABELS = ['a', 'b', 'c', 'd'] as const;
const levelDiff = (l: string) => (l === 'NB' ? 1 : l === 'TH' ? 2 : 3);

console.log('→ Chủ đề');
// Chủ đề hiển thị = Bài 1–15 SGK. Thẻ cũ T20 (không thuộc Bài 1–15) được giữ ở trạng thái ẩn.
for (const l of LESSONS) {
  await sql`insert into topics(code, name, description, sort_order, chapter) values (${l.code}, ${l.name}, ${l.description}, ${l.sort}, ${l.chapter}) on conflict (code) do nothing`;
}
for (const t of TOPICS.filter((x) => x.code === 'T20')) {
  await sql`insert into topics(code, name, description, sort_order, is_active) values (${t.code}, ${t.name}, ${t.description}, ${t.sort}, false) on conflict (code) do nothing`;
}
const topicId = new Map((await sql`select id, code from topics`).map((r) => [r.code, r.id]));
const topicOf = (code: string, tag: string) => topicId.get(lessonOf(code, tag) ?? tag);

// Không tạo lớp mẫu: lớp được tạo khi học sinh đăng ký và tự nhập tên lớp.

console.log('→ Câu hỏi trắc nghiệm');
let added = 0;
for (const { code, q } of ALL_MCQ()) {
  const [topic, level, content, opts, ans, expl] = q;
  const [row] = await sql`insert into questions(code, type, topic_id, level, difficulty, content, explanation, status, source)
    values (${code}, 'mcq', ${topicOf(code, topic)!}, ${level}, ${levelDiff(level)}, ${content}, ${expl}, 'active', 'seed')
    on conflict (code) do nothing returning id`;
  if (!row) continue;
  added++;
  for (let i = 0; i < 4; i++) await sql`insert into question_options(question_id, label, content, is_correct) values (${row.id}, ${LABELS[i]}, ${opts[i]}, ${i === ans})`;
}
console.log(`  thêm mới ${added} câu`);

console.log('→ Câu hỏi đúng/sai');
added = 0;
for (const { code, q } of ALL_TF()) {
  const [topic, level, content, sts] = q;
  const [row] = await sql`insert into questions(code, type, topic_id, level, difficulty, content, explanation, status, source)
    values (${code}, 'tf', ${topicOf(code, topic)!}, ${level}, ${levelDiff(level)}, ${content}, null, 'active', 'seed')
    on conflict (code) do nothing returning id`;
  if (!row) continue;
  added++;
  for (let i = 0; i < 4; i++) await sql`insert into true_false_statements(question_id, label, content, is_true, explanation) values (${row.id}, ${TF_LABELS[i]}, ${sts[i][0]}, ${sts[i][1]}, ${sts[i][2]})`;
}
console.log(`  thêm mới ${added} câu`);

console.log('→ Phiên bản khác của câu hỏi');
{
  const variants = ALL_VARIANTS();
  const codes = variants.map((v) => v.code);
  // Phiên bản giáo viên đã xóa thì không thêm lại.
  const skip = new Set((await sql`select code from questions where code = any(${codes})
    union select target from activity_logs where action = 'question.delete' and target = any(${codes})`).map((r) => r.code));
  const parents = new Map((await sql`select id, code, topic_id, level, difficulty, status from questions where code = any(${variants.map((v) => v.parent)})`).map((r) => [r.code, r]));
  added = 0;
  await sql.begin(async (tx) => {
    for (const v of variants) {
      const p = parents.get(v.parent);
      if (!p || skip.has(v.code)) continue;
      const [row] = await tx`insert into questions(code, type, topic_id, level, difficulty, content, explanation, status, source, variant_of)
        values (${v.code}, ${v.type}, ${p.topic_id}, ${p.level}, ${p.difficulty}, ${v.q[2]}, ${v.type === 'mcq' ? v.q[5] : null}, ${p.status}, 'seed', ${p.id}) returning id`;
      if (v.type === 'mcq') await tx`insert into question_options ${tx(v.q[3].map((content, i) => ({ question_id: row.id, label: LABELS[i], content, is_correct: i === v.q[4] })))}`;
      else await tx`insert into true_false_statements ${tx(v.q[3].map(([content, is_true, explanation], i) => ({ question_id: row.id, label: TF_LABELS[i], content, is_true, explanation })))}`;
      added++;
    }
  });
  console.log(`  thêm mới ${added} phiên bản`);
}

console.log('→ Bộ CSDL thực hành và câu hỏi SQL');
const sqlTopic = topicId.get('B14')!;
async function insertTask(tx: any, setId: number, t: TaskDef, code: string, sortOrder: number, schema: string, datasets: Dataset[]) {
  const orderMatters = t.skill === 'order_by' || !!t.orderKeys;
  const rep = await verifyReference({ skill: t.skill as Skill, schema, referenceSql: t.sql, orderMatters, orderKeys: t.orderKeys }, datasets);
  await tx`insert into sql_tasks(code, database_set_id, topic_id, skill, level, title, prompt, reference_sql, order_matters, order_keys, sort_order, status, verified, verified_at, verify_report)
    values (${code}, ${setId}, ${sqlTopic}, ${t.skill}, ${t.level || 'TH'}, ${t.title || TASK_TITLE[t.skill]}, ${t.prompt}, ${t.sql},
      ${orderMatters}, ${t.orderKeys ? tx.json(t.orderKeys as any) : null}, ${sortOrder}, ${rep.ok ? 'active' : 'draft'}, ${rep.ok}, ${rep.ok ? new Date() : null}, ${tx.json(rep as any)})`;
  return rep.ok;
}

/** Bộ CSDL đã có: chỉ thêm các câu bổ sung còn thiếu, kiểm chứng trên cấu trúc và dữ liệu đang dùng thật. Câu giáo viên đã xóa thì không thêm lại. */
async function addMissingTasks(setId: number, d: DbDef) {
  const extra = d.tasks.filter((t) => t.code);
  const codes = extra.map((t) => t.code!);
  const skip = new Set((await sql`select code from sql_tasks where code = any(${codes})
    union select target from activity_logs where action = 'sqltask.delete' and target = any(${codes})`).map((r) => r.code));
  const missing = extra.filter((t) => !skip.has(t.code!));
  if (!missing.length) { console.log(`  ✓ ${d.name} (đã có)`); return; }
  const { schema, datasets } = await loadSetSnapshot(setId);
  const [{ m }] = await sql`select coalesce(max(sort_order), 0)::int as m from sql_tasks where database_set_id = ${setId}`;
  let ok = 0;
  await sql.begin(async (tx) => {
    for (const [i, t] of missing.entries()) if (await insertTask(tx, setId, t, t.code!, m + i + 1, schema, datasets)) ok++;
  });
  console.log(`  + ${d.name}: thêm ${missing.length} câu bổ sung, ${ok} câu đã kiểm chứng`);
}

for (const d of ALL_DATABASES) {
  const [exists] = await sql`select id from database_sets where code = ${d.code}`;
  if (exists) { await addMissingTasks(exists.id, d); continue; }
  const schema = schemaSql(d);
  const datasets = buildDatasets(d, 3);
  await sql.begin(async (tx) => {
    const [set] = await tx`insert into database_sets(code, name, description, schema_sql, diagram, status)
      values (${d.code}, ${d.name}, ${d.description}, ${schema}, ${tx.json(diagram(d) as any)}, 'active') returning id`;
    for (const [i, ds] of datasets.entries()) {
      await tx`insert into sql_test_cases(database_set_id, name, seed_sql, is_public, sort_order) values (${set.id}, ${ds.name}, ${ds.seed}, ${ds.isPublic}, ${i})`;
    }
    let ok = 0;
    for (const [i, t] of d.tasks.entries()) {
      if (await insertTask(tx, set.id, t, t.code ?? `SQL-${d.code}-${String(i + 1).padStart(2, '0')}`, i + 1, schema, datasets)) ok++;
    }
    console.log(`  + ${d.name}: ${ok}/${d.tasks.length} câu đã kiểm chứng`);
  });
}

const counts = await sql`select type, count(*)::int as n from questions group by type`;
const [{ n: nsql }] = await sql`select count(*)::int as n from sql_tasks`;
console.log('\nNgân hàng hiện có:', Object.fromEntries(counts.map((r) => [r.type, r.n])), 'SQL:', nsql);
await shutdownSandbox();
await closeDb();

/** Kiểm chứng toàn bộ nội dung: chạy mọi câu lệnh đáp án trên bộ dữ liệu công khai + ẩn. */
import { ALL_DATABASES } from '../content/databases/index.js';
import { buildDatasets, schemaSql } from '../content/lib/dbdef.js';
import { verifyReference, type Skill } from '../server/sql/grader.js';
import { shutdownSandbox } from '../server/sql/sandbox.js';
import { ALL_MCQ, ALL_TF, ALL_VARIANTS } from '../content/questions/index.js';
import { TOPICS } from '../content/questions/topics.js';

const REQUIRED: Record<string, number> = { select: 3, where: 4, where_combo: 3, order_by: 2, join: 6, insert: 1, update: 1, delete: 1 };
let bad = 0, warn = 0, total = 0;
const codes = new Set<string>();
for (const d of ALL_DATABASES) {
  if (codes.has(d.code)) { console.log('Trùng mã CSDL', d.code); bad++; }
  codes.add(d.code);
  const counts: Record<string, number> = {};
  const answers = new Set(d.tasks.map((t) => t.sql));
  if (answers.size !== d.tasks.length) { console.log(`[${d.code}] có câu trùng đáp án`); bad++; }
  for (const t of d.tasks) counts[t.skill] = (counts[t.skill] || 0) + 1;
  for (const [k, v] of Object.entries(REQUIRED)) if ((counts[k] || 0) !== v) { console.log(`[${d.code}] cần ${v} câu ${k}, có ${counts[k] || 0}`); bad++; }
  for (const t of d.tables) {
    if (t.rows.length < 5 || t.rows.length > 15) console.log(`[${d.code}] bảng ${t.name} có ${t.rows.length} bản ghi`);
    for (const r of t.rows) if (r.length !== t.columns.length) { console.log(`[${d.code}] bảng ${t.name} sai số cột ở`, r); bad++; }
  }
  const schema = schemaSql(d);
  const ds = buildDatasets(d);
  for (const [i, t] of d.tasks.entries()) {
    total++;
    const r = await verifyReference({ skill: t.skill as Skill, schema, referenceSql: t.sql, orderMatters: t.skill === 'order_by' || !!t.orderKeys, orderKeys: t.orderKeys }, ds);
    if (!r.ok) { bad++; console.log(`✗ [${d.code} #${i + 1} ${t.skill}]`, r.issues.join(' | ')); }
    if (r.warnings.length) { warn++; console.log(`! [${d.code} #${i + 1} ${t.skill}]`, r.warnings.join(' | ')); }
  }
}
// ---------- kiểm tra ngân hàng câu hỏi ----------
const topicCodes = new Set(TOPICS.map((t) => t.code));
const stems = new Map<string, string>();
let qBad = 0;
const variants = ALL_VARIANTS();
const allMcq = [...ALL_MCQ(), ...variants.flatMap((v) => (v.type === 'mcq' ? [v] : []))];
const allTf = [...ALL_TF(), ...variants.flatMap((v) => (v.type === 'tf' ? [v] : []))];
for (const { code, q } of allMcq) {
  const [topic, level, stem, opts, ans, expl] = q;
  const err = (m: string) => { qBad++; console.log(`✗ [${code}] ${m}`); };
  if (!topicCodes.has(topic)) err('chủ đề không tồn tại');
  if (!['NB', 'TH', 'VD'].includes(level)) err('mức độ sai');
  if (stem.trim().length < 8) err('nội dung quá ngắn');
  if (opts.length !== 4 || opts.some((o) => !o.trim())) err('cần đủ 4 phương án');
  if (new Set(opts.map((o) => o.trim().toLowerCase())).size !== 4) err('có phương án trùng nhau');
  if (![0, 1, 2, 3].includes(ans)) err('chỉ số đáp án sai');
  if (!expl || expl.trim().length < 8) err('thiếu giải thích');
  const key = stem.toLowerCase().replace(/\s+/g, ' ').trim();
  if (stems.has(key)) err(`trùng nội dung với ${stems.get(key)}`); else stems.set(key, code);
}
for (const { code, q } of allTf) {
  const [topic, level, ctx, sts] = q;
  const err = (m: string) => { qBad++; console.log(`✗ [${code}] ${m}`); };
  if (!topicCodes.has(topic)) err('chủ đề không tồn tại');
  if (!['NB', 'TH', 'VD'].includes(level)) err('mức độ sai');
  if (ctx.trim().length < 8) err('ngữ cảnh quá ngắn');
  if (sts.length !== 4 || sts.some((x) => !x[0].trim() || typeof x[1] !== 'boolean')) err('cần đủ 4 nhận định có đáp án Đúng/Sai');
}
// Phiên bản phải có đáp án khác câu gốc, nếu không học sinh vẫn chuyền đáp án được.
const rootMcq = new Map(ALL_MCQ().map((x) => [x.code, x.q])), rootTf = new Map(ALL_TF().map((x) => [x.code, x.q]));
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
for (const v of variants) {
  if (v.type === 'mcq') { const g = rootMcq.get(v.parent)!; if (norm(g[3][g[4]]) === norm(v.q[3][v.q[4]])) { qBad++; console.log(`✗ [${v.code}] đáp án đúng trùng câu gốc`); } }
  else { const g = new Set(rootTf.get(v.parent)![3].map((s) => norm(s[0]))); if (v.q[3].some((s) => g.has(norm(s[0])))) { qBad++; console.log(`✗ [${v.code}] có nhận định trùng câu gốc`); } }
}
const mcqCount = ALL_MCQ().length, tfCount = ALL_TF().length;
console.log(`Ngân hàng: ${mcqCount} câu trắc nghiệm, ${tfCount} câu đúng/sai, ${variants.length} phiên bản khác, lỗi: ${qBad}`);
bad += qBad;
console.log(`\n${ALL_DATABASES.length} CSDL, ${total} câu SQL, lỗi: ${bad}, cảnh báo: ${warn}`);
await shutdownSandbox();
process.exit(bad ? 1 : 0);

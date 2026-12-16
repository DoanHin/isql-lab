/** Truy xuất bộ CSDL thực hành, bộ dữ liệu kiểm thử và dữ liệu công khai để hiển thị. */
import { db } from '../db.js';
import { HttpError } from '../http.js';
import { executeRuns, type TableState } from './sandbox.js';
import type { Dataset } from './grader.js';

export interface SetSnapshot {
  id: number; code: string; name: string; description: string; schema: string; diagram: any;
  datasets: Dataset[]; // [0] công khai
}

export async function loadSetSnapshot(setId: number): Promise<SetSnapshot> {
  const [s] = await db()`select id, code, name, description, schema_sql, diagram from database_sets where id = ${setId}`;
  if (!s) throw new HttpError(404, 'Không tìm thấy bộ CSDL.');
  const cases = await db()`select name, seed_sql, is_public from sql_test_cases where database_set_id = ${setId} and sql_task_id is null order by is_public desc, sort_order, id`;
  return {
    id: s.id, code: s.code, name: s.name, description: s.description, schema: s.schema_sql, diagram: s.diagram,
    datasets: cases.map((c) => ({ name: c.name, seed: c.seed_sql, isPublic: c.is_public })),
  };
}

export async function taskDatasets(setSnap: SetSnapshot, taskId: string): Promise<Dataset[]> {
  const extra = await db()`select name, seed_sql from sql_test_cases where sql_task_id = ${taskId} order by sort_order, id`;
  return [...setSnap.datasets, ...extra.map((c) => ({ name: c.name, seed: c.seed_sql, isPublic: false }))];
}

const publicCache = new Map<string, { at: number; data: TableState }>();
/** Dữ liệu công khai dạng bảng (để học sinh quan sát). */
export async function publicTables(schema: string, seed: string): Promise<TableState> {
  const key = schema.length + ':' + seed.length + ':' + hash(schema + seed);
  const hit = publicCache.get(key);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.data;
  const [out] = await executeRuns([{ setup: schema + '\n' + seed, statements: [], capture: 'after', maxRows: 500 }], 5000);
  if (publicCache.size > 200) publicCache.clear();
  publicCache.set(key, { at: Date.now(), data: out.after! });
  return out.after!;
}

/** Đọc cấu trúc bảng (cột, khóa chính, khóa ngoại) từ câu lệnh khởi tạo – dùng cho bộ CSDL do giáo viên tự thêm. */
export async function introspectSchema(schema: string, seed = '') {
  const [out] = await executeRuns([{ setup: schema + '\n' + seed, statements: [
    { kind: 'select', sql: "SELECT m.name AS tbl, p.name, p.type, p.pk, p.\"notnull\" FROM sqlite_master m JOIN pragma_table_info(m.name) p WHERE m.type = 'table' AND m.name NOT LIKE 'sqlite_%' ORDER BY m.rowid, p.cid" },
    { kind: 'select', sql: "SELECT m.name AS tbl, f.\"from\", f.\"table\", f.\"to\" FROM sqlite_master m JOIN pragma_foreign_key_list(m.name) f WHERE m.type = 'table'" },
  ], capture: 'after', maxRows: 5000 }], 5000);
  if (out.error) throw new HttpError(400, 'Câu lệnh khởi tạo CSDL bị lỗi: ' + out.error.message);
  const cols = out.results[0].rows as any[][];
  const fks = out.results[1].rows as any[][];
  const tables: any[] = [];
  for (const [tbl, name, type, pk, notnull] of cols) {
    let t = tables.find((x) => x.name === tbl);
    if (!t) { t = { name: tbl, label: tbl, columns: [] }; tables.push(t); }
    const fk = fks.find((f) => f[0] === tbl && f[1] === name);
    t.columns.push({ name, type: String(type || 'TEXT').toUpperCase(), label: name, pk: Number(pk) > 0, notNull: !!notnull, ref: fk ? `${fk[2]}.${fk[3] || name}` : null });
  }
  return { tables, relations: fks.map((f) => ({ from: `${f[0]}.${f[1]}`, to: `${f[2]}.${f[3] || f[1]}` })), state: out.after! };
}

function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

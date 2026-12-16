/**
 * Bộ chấm SQL dựa trên KẾT QUẢ THỰC THI (không so sánh chuỗi câu lệnh).
 *  - SELECT: so sánh số cột, giá trị từng cột (cho phép đổi thứ tự cột, không bắt buộc trùng bí danh),
 *    số bản ghi, bản ghi trùng lặp (so sánh đa tập), NULL, thứ tự khi đề yêu cầu sắp xếp.
 *  - INSERT/UPDATE/DELETE: so sánh trạng thái TOÀN BỘ các bảng sau khi thực thi với trạng thái chuẩn,
 *    phát hiện thay đổi ngoài phạm vi yêu cầu.
 *  - Chạy câu lệnh chuẩn và câu lệnh học sinh trên bộ dữ liệu công khai + các bộ dữ liệu kiểm thử ẩn.
 */
import { executeRuns, SandboxTimeout, type RunOutput, type TableState } from './sandbox.js';
import { parseStudentSql, SqlValidationError, translateSqliteError, type ParsedStmt } from './validate.js';

export type Skill = 'select' | 'where' | 'where_combo' | 'order_by' | 'join' | 'insert' | 'update' | 'delete';
export const MODIFY_SKILLS: Skill[] = ['insert', 'update', 'delete'];
export type OrderKey = [number, 'asc' | 'desc'];

export interface Dataset { name: string; seed: string; isPublic: boolean }
export interface GradeTask {
  skill: Skill;
  schema: string;
  referenceSql: string;
  orderMatters: boolean;
  orderKeys?: OrderKey[] | null;
}
export interface TestOutcome { name: string; isPublic: boolean; ok: boolean; message: string }
export interface GradeResult {
  ok: boolean;          // vượt qua tất cả
  passed: number;
  total: number;
  fraction: number;
  error: string | null; // lỗi kiểm tra/cú pháp chung (không chạy được)
  tests: TestOutcome[];
}

// ---------- chuẩn hóa giá trị ----------
function norm(v: unknown): string {
  if (v === null || v === undefined) return '∅';
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return 'n:' + String(v);
    const r = Math.round(v * 1e6) / 1e6;
    return 'n:' + (Object.is(r, -0) ? 0 : r);
  }
  if (typeof v === 'bigint') return 'n:' + v.toString();
  return 's:' + String(v);
}
const rowKey = (r: unknown[]) => r.map(norm).join('\u0001');

function multisetEqual(a: unknown[][], b: unknown[][]) {
  if (a.length !== b.length) return false;
  const m = new Map<string, number>();
  for (const r of a) { const k = rowKey(r); m.set(k, (m.get(k) || 0) + 1); }
  for (const r of b) { const k = rowKey(r); const c = m.get(k); if (!c) return false; m.set(k, c - 1); }
  return true;
}

function cmpVal(x: unknown, y: unknown): number {
  // Thứ tự của SQLite: NULL < số < chuỗi
  const rank = (v: unknown) => (v === null || v === undefined ? 0 : typeof v === 'number' ? 1 : 2);
  const rx = rank(x), ry = rank(y);
  if (rx !== ry) return rx - ry;
  if (rx === 0) return 0;
  if (rx === 1) return (x as number) - (y as number);
  const a = String(x), b = String(y);
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Tìm hoán vị cột của học sinh khớp với cột chuẩn (dựa trên dấu hiệu giá trị của từng cột). */
function findColumnMapping(ref: unknown[][], stu: unknown[][], ncol: number): number[] | null {
  const sig = (rows: unknown[][], j: number) => rows.map((r) => norm(r[j])).sort().join('\u0002');
  const refSig = Array.from({ length: ncol }, (_, j) => sig(ref, j));
  const stuSig = Array.from({ length: ncol }, (_, j) => sig(stu, j));
  const used = new Array(ncol).fill(false);
  const map: number[] = new Array(ncol).fill(-1);
  const bt = (j: number): boolean => {
    if (j === ncol) {
      const re = stu.map((r) => map.map((k) => r[k]));
      return multisetEqual(ref, re);
    }
    // ưu tiên đúng vị trí
    const cands = [j, ...Array.from({ length: ncol }, (_, k) => k).filter((k) => k !== j)];
    for (const k of cands) {
      if (used[k] || stuSig[k] !== refSig[j]) continue;
      used[k] = true; map[j] = k;
      if (bt(j + 1)) return true;
      used[k] = false;
    }
    return false;
  };
  return bt(0) ? map.slice() : null;
}

function isSortedBy(rows: unknown[][], keys: OrderKey[]) {
  for (let i = 1; i < rows.length; i++) {
    for (const [col, dir] of keys) {
      const c = cmpVal(rows[i - 1][col], rows[i][col]) * (dir === 'desc' ? -1 : 1);
      if (c < 0) break;
      if (c > 0) return false;
    }
  }
  return true;
}

export function compareSelect(
  ref: { columns: string[]; rows: unknown[][] },
  stu: { columns: string[]; rows: unknown[][]; truncated?: boolean },
  opts: { orderMatters: boolean; orderKeys?: OrderKey[] | null },
): { ok: boolean; message: string } {
  if (stu.truncated) return { ok: false, message: 'Kết quả có quá nhiều bản ghi so với yêu cầu.' };
  const nc = ref.columns.length;
  if (stu.columns.length !== nc) return { ok: false, message: `Số cột chưa đúng: cần ${nc} cột, câu lệnh của bạn trả về ${stu.columns.length} cột.` };
  if (stu.rows.length !== ref.rows.length) {
    const distinctStu = new Set(stu.rows.map(rowKey)).size;
    const distinctRef = new Set(ref.rows.map(rowKey)).size;
    if (distinctStu === distinctRef && stu.rows.length > ref.rows.length)
      return { ok: false, message: `Số bản ghi chưa đúng: cần ${ref.rows.length}, của bạn ${stu.rows.length} (có bản ghi bị trùng lặp).` };
    return { ok: false, message: `Số bản ghi chưa đúng: cần ${ref.rows.length}, của bạn ${stu.rows.length}.` };
  }
  let rows = stu.rows;
  if (!multisetEqual(ref.rows, rows)) {
    const map = findColumnMapping(ref.rows, stu.rows, nc);
    if (!map) {
      // xác định cột nào sai để gợi ý
      return { ok: false, message: 'Số bản ghi đúng nhưng giá trị dữ liệu (hoặc các cột được chọn) chưa đúng yêu cầu.' };
    }
    rows = stu.rows.map((r) => map.map((k) => r[k]));
  }
  if (opts.orderMatters) {
    if (opts.orderKeys && opts.orderKeys.length) {
      if (!isSortedBy(rows, opts.orderKeys)) return { ok: false, message: 'Dữ liệu đúng nhưng thứ tự sắp xếp chưa đúng yêu cầu.' };
    } else {
      for (let i = 0; i < rows.length; i++) {
        if (rowKey(rows[i]) !== rowKey(ref.rows[i])) return { ok: false, message: 'Dữ liệu đúng nhưng thứ tự sắp xếp chưa đúng yêu cầu.' };
      }
    }
  }
  return { ok: true, message: 'Kết quả chính xác.' };
}

export function compareState(ref: TableState, stu: TableState, before?: TableState): { ok: boolean; message: string } {
  for (const [name, t] of Object.entries(ref)) {
    const s = stu[name];
    if (!s) return { ok: false, message: `Bảng ${name} không còn tồn tại.` };
    const changedInRef = before ? !multisetEqual(before[name]?.rows ?? [], t.rows) : true;
    if (!multisetEqual(t.rows, s.rows)) {
      if (!changedInRef) return { ok: false, message: `Bảng ${name} không được phép thay đổi nhưng câu lệnh của bạn đã làm thay đổi dữ liệu bảng này.` };
      if (t.rows.length !== s.rows.length) return { ok: false, message: `Sau khi thực hiện, bảng ${name} cần có ${t.rows.length} bản ghi, của bạn có ${s.rows.length} bản ghi.` };
      return { ok: false, message: `Dữ liệu bảng ${name} sau khi thực hiện chưa đúng yêu cầu (sai giá trị hoặc thay đổi ngoài phạm vi).` };
    }
  }
  return { ok: true, message: 'Trạng thái dữ liệu sau khi thực hiện chính xác.' };
}

function lastSelect(out: RunOutput) {
  for (let i = out.results.length - 1; i >= 0; i--) {
    const r = out.results[i];
    if (r.kind === 'select') return r as { columns: string[]; rows: unknown[][]; truncated?: boolean };
  }
  return null;
}

/** Phân tích câu lệnh chuẩn (của giáo viên) – cùng bộ kiểm tra như học sinh. */
export function parseReference(sql: string): ParsedStmt[] {
  return parseStudentSql(sql, { maxStatements: 10, maxLength: 20000 });
}

export async function gradeSql(task: GradeTask, datasets: Dataset[], studentSql: string): Promise<GradeResult> {
  const total = datasets.length;
  const fail = (error: string): GradeResult => ({ ok: false, passed: 0, total, fraction: 0, error, tests: datasets.map((d) => ({ name: d.name, isPublic: d.isPublic, ok: false, message: error })) });
  let stu: ParsedStmt[];
  try { stu = parseStudentSql(studentSql); } catch (e) {
    if (e instanceof SqlValidationError) return fail(e.message);
    throw e;
  }
  const isModify = MODIFY_SKILLS.includes(task.skill);
  if (!isModify && !stu.some((s) => s.kind === 'select')) return fail('Yêu cầu này cần câu lệnh SELECT để truy vấn dữ liệu.');
  if (isModify && !stu.some((s) => s.kind === task.skill)) {
    return fail(`Yêu cầu này cần sử dụng câu lệnh ${task.skill.toUpperCase()}${task.skill === 'insert' ? ' INTO' : ''}.`);
  }
  const ref = parseReference(task.referenceSql);
  const runs = datasets.flatMap((d) => [
    { setup: task.schema + '\n' + d.seed, statements: ref, capture: 'both' as const, maxRows: 5000 },
    { setup: task.schema + '\n' + d.seed, statements: stu, capture: 'after' as const, maxRows: 5000 },
  ]);
  let outs: RunOutput[];
  try { outs = await executeRuns(runs, 8000); } catch (e) {
    if (e instanceof SandboxTimeout) return fail(e.message);
    return fail('Không thực thi được câu lệnh: ' + (e as Error).message);
  }
  const tests: TestOutcome[] = datasets.map((d, i) => {
    const r = outs[i * 2], s = outs[i * 2 + 1];
    if (r.error) return { name: d.name, isPublic: d.isPublic, ok: false, message: 'Lỗi câu lệnh chuẩn (báo giáo viên): ' + r.error.message };
    if (s.error) return { name: d.name, isPublic: d.isPublic, ok: false, message: translateSqliteError(s.error.message) };
    if (isModify) {
      const c = compareState(r.after!, s.after!, r.before);
      return { name: d.name, isPublic: d.isPublic, ...c };
    }
    const rs = lastSelect(r)!, ss = lastSelect(s);
    if (!ss) return { name: d.name, isPublic: d.isPublic, ok: false, message: 'Không có kết quả SELECT.' };
    const st = compareState(r.after!, s.after!, r.before);
    if (!st.ok) return { name: d.name, isPublic: d.isPublic, ok: false, message: 'Câu truy vấn không được làm thay đổi dữ liệu. ' + st.message };
    const c = compareSelect(rs, ss, { orderMatters: task.orderMatters, orderKeys: task.orderKeys });
    return { name: d.name, isPublic: d.isPublic, ...c };
  });
  const passed = tests.filter((t) => t.ok).length;
  return { ok: passed === total, passed, total, fraction: total ? passed / total : 0, error: null, tests };
}

/** Chạy thử câu lệnh trên bộ dữ liệu công khai, trả về kết quả hiển thị. */
export async function runPublic(schema: string, seed: string, sql: string) {
  let stmts: ParsedStmt[];
  try { stmts = parseStudentSql(sql); } catch (e) {
    if (e instanceof SqlValidationError) return { ok: false as const, error: e.message, results: [], changedTables: {} };
    throw e;
  }
  let out: RunOutput;
  try { [out] = await executeRuns([{ setup: schema + '\n' + seed, statements: stmts, capture: 'both', maxRows: 300 }], 5000); } catch (e) {
    return { ok: false as const, error: e instanceof SandboxTimeout ? e.message : 'Không thực thi được câu lệnh.', results: [], changedTables: {} };
  }
  const changedTables: TableState = {};
  if (out.before && out.after) {
    for (const [name, t] of Object.entries(out.after)) {
      if (!multisetEqual(out.before[name]?.rows ?? [], t.rows)) changedTables[name] = t;
    }
  }
  return {
    ok: !out.error,
    error: out.error ? (stmts.length > 1 ? `Câu lệnh thứ ${out.error.index + 1}: ` : '') + translateSqliteError(out.error.message) : null,
    results: out.results,
    changedTables,
  };
}

/** Kiểm chứng câu lệnh chuẩn trên mọi bộ dữ liệu (dùng khi giáo viên thêm/sửa bài). */
export async function verifyReference(task: GradeTask, datasets: Dataset[]) {
  const issues: string[] = [];
  const warnings: string[] = [];
  let ref: ParsedStmt[];
  try { ref = parseReference(task.referenceSql); } catch (e) { return { ok: false, issues: [(e as Error).message], warnings, summary: [] as unknown[] }; }
  const isModify = MODIFY_SKILLS.includes(task.skill);
  if (isModify && !ref.some((s) => s.kind === task.skill)) issues.push(`Câu lệnh đáp án phải chứa ${task.skill.toUpperCase()}.`);
  if (!isModify && !ref.some((s) => s.kind === 'select')) issues.push('Câu lệnh đáp án phải có SELECT.');
  if (datasets.filter((d) => !d.isPublic).length < 2) issues.push('Cần ít nhất 2 bộ dữ liệu kiểm thử ẩn.');
  if (!datasets.some((d) => d.isPublic)) issues.push('Thiếu bộ dữ liệu công khai.');
  const outs = await executeRuns(datasets.map((d) => ({ setup: task.schema + '\n' + d.seed, statements: ref, capture: 'both' as const, maxRows: 5000 })), 10000);
  const summary = datasets.map((d, i) => {
    const o = outs[i];
    if (o.error) { issues.push(`Bộ dữ liệu "${d.name}": ${translateSqliteError(o.error.message)}`); return { name: d.name, error: o.error.message }; }
    if (isModify) {
      const changed = Object.keys(o.after!).filter((t) => !multisetEqual(o.before![t].rows, o.after![t].rows));
      if (!changed.length) warnings.push(`Bộ dữ liệu "${d.name}": câu lệnh đáp án không làm thay đổi dữ liệu (test yếu).`);
      return { name: d.name, changedTables: changed };
    }
    const sel = lastSelect(o)!;
    if (!sel.rows.length) (d.isPublic ? issues : warnings).push(`Bộ dữ liệu "${d.name}": kết quả đáp án rỗng.`);
    if (task.orderMatters && task.orderKeys?.length && !isSortedBy(sel.rows, task.orderKeys)) issues.push(`Bộ dữ liệu "${d.name}": khóa sắp xếp khai báo không khớp kết quả đáp án.`);
    return { name: d.name, rows: sel.rows.length, columns: sel.columns };
  });
  // test ẩn phải khác kết quả công khai để phát hiện "viết cứng kết quả"
  if (!isModify && !issues.length) {
    const pubIdx = datasets.findIndex((d) => d.isPublic);
    const pub = lastSelect(outs[pubIdx]);
    const same = datasets.filter((d, i) => !d.isPublic && pub && multisetEqual(pub.rows, lastSelect(outs[i])!.rows));
    if (same.length === datasets.filter((d) => !d.isPublic).length) issues.push('Mọi bộ test ẩn cho kết quả giống bộ công khai – không phát hiện được câu lệnh viết cứng kết quả.');
    else if (same.length) warnings.push(`${same.length} bộ test ẩn cho kết quả giống bộ công khai.`);
  }
  return { ok: issues.length === 0, issues, warnings, summary };
}

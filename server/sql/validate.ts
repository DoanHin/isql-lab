/**
 * Phân tích & kiểm tra câu lệnh SQL của học sinh TRƯỚC khi đưa vào sandbox.
 * Đây là lớp bảo vệ thứ nhất (kiểm tra loại câu lệnh + danh sách hàm cho phép).
 * Lớp thứ hai là sandbox: SQLite WebAssembly chạy trong worker thread riêng, CSDL tạm trong bộ nhớ,
 * không có hệ thống tệp thật, không có mạng, không có extension, giới hạn thời gian/bộ nhớ/số dòng.
 */
export type StmtKind = 'select' | 'insert' | 'update' | 'delete';
export interface ParsedStmt { sql: string; kind: StmtKind }

export class SqlValidationError extends Error {}

const FORBIDDEN = new Set([
  'ATTACH', 'DETACH', 'PRAGMA', 'VACUUM', 'RECURSIVE', 'LOAD_EXTENSION', 'CREATE', 'DROP', 'ALTER', 'REINDEX',
  'ANALYZE', 'SAVEPOINT', 'RELEASE', 'BEGIN', 'COMMIT', 'ROLLBACK', 'TRIGGER', 'VIRTUAL', 'WITH', 'EXPLAIN',
  'SQLITE_MASTER', 'SQLITE_SCHEMA', 'SQLITE_TEMP_MASTER', 'TEMP', 'TEMPORARY',
]);

const ALLOWED_FUNCS = new Set([
  'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'TOTAL', 'ROUND', 'ABS', 'UPPER', 'LOWER', 'LENGTH', 'SUBSTR', 'SUBSTRING',
  'TRIM', 'LTRIM', 'RTRIM', 'REPLACE', 'INSTR', 'COALESCE', 'IFNULL', 'NULLIF', 'CAST', 'DATE', 'TIME', 'DATETIME',
  'STRFTIME', 'JULIANDAY', 'GROUP_CONCAT', 'IIF', 'TYPEOF', 'SIGN',
]);

// Từ khóa có thể đứng ngay trước dấu "(" mà không phải lời gọi hàm
const KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'IN', 'EXISTS', 'VALUES', 'ON', 'AS', 'JOIN', 'INNER', 'LEFT', 'RIGHT',
  'OUTER', 'CROSS', 'NATURAL', 'USING', 'THEN', 'ELSE', 'WHEN', 'CASE', 'SET', 'BY', 'HAVING', 'UNION', 'ALL', 'EXCEPT',
  'INTERSECT', 'IS', 'LIKE', 'BETWEEN', 'DISTINCT', 'INTO', 'TABLE', 'LIMIT', 'OFFSET', 'GROUP', 'ORDER', 'ASC', 'DESC',
  'NULL', 'GLOB', 'ESCAPE', 'COLLATE', 'UPDATE', 'DELETE', 'INSERT', 'REPLACE_INTO', 'OR_', 'DEFAULT', 'RETURNING',
]);

interface Tok { t: 'word' | 'punct' | 'str' | 'num'; v: string }

function tokenize(src: string): { stmts: { text: string; toks: Tok[] }[] } {
  const stmts: { text: string; toks: Tok[] }[] = [];
  let toks: Tok[] = [];
  let start = 0;
  let i = 0;
  const n = src.length;
  const push = (end: number) => {
    const text = src.slice(start, end).trim();
    if (toks.length) stmts.push({ text, toks });
    toks = [];
    start = end + 1;
  };
  while (i < n) {
    const c = src[i];
    if (c === '-' && src[i + 1] === '-') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') {
      const e = src.indexOf('*/', i + 2);
      if (e < 0) throw new SqlValidationError('Chú thích /* ... */ chưa được đóng.');
      i = e + 2; continue;
    }
    if (c === "'") {
      let j = i + 1; let s = '';
      for (;;) {
        if (j >= n) throw new SqlValidationError('Chuỗi ký tự (dấu nháy đơn) chưa được đóng.');
        if (src[j] === "'") { if (src[j + 1] === "'") { s += "'"; j += 2; continue; } break; }
        s += src[j++];
      }
      toks.push({ t: 'str', v: s }); i = j + 1; continue;
    }
    if (c === '"' || c === '`' || c === '[') {
      const close = c === '[' ? ']' : c;
      const e = src.indexOf(close, i + 1);
      if (e < 0) throw new SqlValidationError('Tên định danh trong dấu ngoặc/nháy chưa được đóng.');
      toks.push({ t: 'word', v: src.slice(i + 1, e).toUpperCase() + '\u0000q' }); i = e + 1; continue;
    }
    if (/\s/.test(c)) { i++; continue; }
    if (/[A-Za-z_À-ỹ]/.test(c)) {
      let j = i; while (j < n && /[A-Za-z0-9_$À-ỹ]/.test(src[j])) j++;
      toks.push({ t: 'word', v: src.slice(i, j).toUpperCase() }); i = j; continue;
    }
    if (/[0-9.]/.test(c)) {
      let j = i; while (j < n && /[0-9.eE+\-xXa-fA-F]/.test(src[j]) && !(src[j] === '-' && !/[eE]/.test(src[j - 1])) && !(src[j] === '+' && !/[eE]/.test(src[j - 1]))) j++;
      toks.push({ t: 'num', v: src.slice(i, j) }); i = j; continue;
    }
    if (c === ';') { push(i); i++; continue; }
    if (c === '?' || c === ':' || c === '@' || c === '$') {
      throw new SqlValidationError('Không được dùng tham số (?, :ten, @ten, $ten) trong câu lệnh.');
    }
    toks.push({ t: 'punct', v: c }); i++;
  }
  push(n);
  return { stmts };
}

export function parseStudentSql(src: string, opts: { maxStatements?: number; maxLength?: number } = {}): ParsedStmt[] {
  const maxLength = opts.maxLength ?? 5000;
  if (typeof src !== 'string' || !src.trim()) throw new SqlValidationError('Bạn chưa nhập câu lệnh SQL.');
  if (src.length > maxLength) throw new SqlValidationError(`Câu lệnh quá dài (tối đa ${maxLength} ký tự).`);
  const { stmts } = tokenize(src);
  if (!stmts.length) throw new SqlValidationError('Bạn chưa nhập câu lệnh SQL.');
  const max = opts.maxStatements ?? 10;
  if (stmts.length > max) throw new SqlValidationError(`Chỉ được viết tối đa ${max} câu lệnh trong một lần chạy.`);
  const out: ParsedStmt[] = [];
  stmts.forEach((s, idx) => {
    const label = stmts.length > 1 ? ` (câu lệnh thứ ${idx + 1})` : '';
    const first = s.toks[0];
    if (first.t !== 'word') throw new SqlValidationError(`Câu lệnh phải bắt đầu bằng SELECT, INSERT, UPDATE hoặc DELETE${label}.`);
    let kind: StmtKind;
    switch (first.v) {
      case 'SELECT': kind = 'select'; break;
      case 'INSERT': kind = 'insert'; break;
      case 'UPDATE': kind = 'update'; break;
      case 'DELETE': kind = 'delete'; break;
      case 'REPLACE': kind = 'insert'; break;
      default:
        throw new SqlValidationError(`Câu lệnh "${first.v.replace('\u0000q', '')}" không thuộc phạm vi bài thực hành. Chỉ cho phép SELECT, INSERT, UPDATE, DELETE${label}.`);
    }
    for (let k = 0; k < s.toks.length; k++) {
      const tk = s.toks[k];
      if (tk.t !== 'word') continue;
      const bare = tk.v.replace('\u0000q', '');
      if (FORBIDDEN.has(bare) && !tk.v.endsWith('\u0000q')) {
        throw new SqlValidationError(`Từ khóa "${bare}" không được phép sử dụng trong bài thực hành${label}.`);
      }
      if (bare.startsWith('SQLITE_')) throw new SqlValidationError(`Không được truy cập bảng hệ thống "${bare.toLowerCase()}"${label}.`);
      const next = s.toks[k + 1];
      if (next && next.t === 'punct' && next.v === '(' && !tk.v.endsWith('\u0000q')) {
        const prev = s.toks[k - 1];
        if (KEYWORDS.has(bare)) continue;
        if (prev && prev.t === 'word' && (prev.v === 'INTO' || prev.v === 'TABLE')) continue; // INSERT INTO bang(...)
        if (!ALLOWED_FUNCS.has(bare)) {
          throw new SqlValidationError(`Hàm "${bare.toLowerCase()}()" không được phép dùng trong bài thực hành${label}.`);
        }
      }
    }
    out.push({ sql: s.text, kind });
  });
  return out;
}

/** Dịch thông báo lỗi SQLite sang tiếng Việt cho học sinh. */
export function translateSqliteError(msg: string): string {
  const m = String(msg || '');
  let r: RegExpMatchArray | null;
  if ((r = m.match(/no such table: (\S+)/))) return `Không tồn tại bảng "${r[1]}". Hãy kiểm tra lại tên bảng.`;
  if ((r = m.match(/no such column: (\S+)/))) return `Không tồn tại cột "${r[1]}". Hãy kiểm tra lại tên trường.`;
  if ((r = m.match(/near "(.*)": syntax error/))) return `Lỗi cú pháp gần "${r[1]}".`;
  if (/incomplete input/.test(m)) return 'Câu lệnh chưa hoàn chỉnh (thiếu phần cuối câu lệnh).';
  if ((r = m.match(/ambiguous column name: (\S+)/))) return `Tên cột "${r[1]}" không rõ thuộc bảng nào. Hãy ghi rõ dạng bang.cot.`;
  if ((r = m.match(/UNIQUE constraint failed: (\S+)/))) return `Vi phạm ràng buộc duy nhất / khóa chính (${r[1]}): giá trị bị trùng.`;
  if (/FOREIGN KEY constraint failed/.test(m)) return 'Vi phạm ràng buộc khóa ngoại: giá trị tham chiếu không tồn tại hoặc bản ghi đang được tham chiếu.';
  if ((r = m.match(/NOT NULL constraint failed: (\S+)/))) return `Trường ${r[1]} không được để trống (NOT NULL).`;
  if ((r = m.match(/CHECK constraint failed: (.+)/))) return `Vi phạm ràng buộc kiểm tra (CHECK): ${r[1]}.`;
  if ((r = m.match(/table (\S+) has (\d+) columns but (\d+) values were supplied/))) return `Bảng ${r[1]} có ${r[2]} cột nhưng câu lệnh cung cấp ${r[3]} giá trị.`;
  if ((r = m.match(/(\d+) values for (\d+) columns/))) return `Số giá trị (${r[1]}) không khớp với số cột (${r[2]}).`;
  if ((r = m.match(/no such function: (\S+)/))) return `Không có hàm "${r[1]}".`;
  if (/misuse of aggregate/.test(m)) return 'Dùng hàm gộp (COUNT, SUM, ...) không đúng vị trí.';
  if (/a GROUP BY clause is required/.test(m)) return 'Cần mệnh đề GROUP BY.';
  if (/database or disk is full/.test(m)) return 'Câu lệnh tạo ra quá nhiều dữ liệu, vượt giới hạn cho phép.';
  if (/out of memory/i.test(m)) return 'Câu lệnh sử dụng quá nhiều bộ nhớ.';
  if (/__READONLY__/.test(m)) return 'Câu lệnh SELECT không được làm thay đổi dữ liệu.';
  return 'Lỗi SQL: ' + m;
}

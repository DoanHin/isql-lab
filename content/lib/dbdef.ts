/**
 * Định nghĩa bộ CSDL thực hành dạng dữ liệu có cấu trúc → sinh SQL khởi tạo,
 * dữ liệu công khai và các bộ dữ liệu kiểm thử ẩn (cùng cấu trúc, khác dữ liệu).
 */
export type ColType = 'INTEGER' | 'REAL' | 'TEXT';
export interface ColDef {
  name: string;
  type: ColType;
  label: string;          // mô tả tiếng Việt
  pk?: boolean;
  ref?: string;           // "bang.cot" – khóa ngoại
  notNull?: boolean;
  fixed?: boolean;        // không xáo trộn khi sinh dữ liệu ẩn
}
export interface TableDef { name: string; label: string; columns: ColDef[]; rows: (string | number | null)[][] }
export interface TaskDef {
  skill: 'select' | 'where' | 'where_combo' | 'order_by' | 'join' | 'insert' | 'update' | 'delete';
  level?: 'NB' | 'TH' | 'VD';
  title?: string;
  prompt: string;
  sql: string;
  orderKeys?: [number, 'asc' | 'desc'][];
  code?: string;          // mã câu của đợt bổ sung; bỏ trống thì mã theo số thứ tự (01–15)
}
export interface DbDef {
  code: string;
  name: string;
  description: string;
  tables: TableDef[];
  tasks: TaskDef[];
}

export function defineDb(d: DbDef): DbDef { return d; }

const q = (v: string | number | null) => (v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

export function schemaSql(d: DbDef): string {
  return d.tables.map((t) => {
    const pks = t.columns.filter((c) => c.pk).map((c) => c.name);
    const cols = t.columns.map((c) => `  ${c.name} ${c.type}${c.notNull || c.pk ? ' NOT NULL' : ''}`);
    const cons = [`  PRIMARY KEY (${pks.join(', ')})`];
    for (const c of t.columns) if (c.ref) { const [rt, rc] = c.ref.split('.'); cons.push(`  FOREIGN KEY (${c.name}) REFERENCES ${rt}(${rc})`); }
    return `CREATE TABLE ${t.name} (\n${[...cols, ...cons].join(',\n')}\n);`;
  }).join('\n');
}

export function seedSql(tables: { name: string; columns: { name: string }[]; rows: (string | number | null)[][] }[]): string {
  return tables.filter((t) => t.rows.length).map((t) =>
    `INSERT INTO ${t.name} (${t.columns.map((c) => c.name).join(', ')}) VALUES\n` +
    t.rows.map((r) => '  (' + r.map(q).join(', ') + ')').join(',\n') + ';').join('\n');
}

export function diagram(d: DbDef) {
  return {
    tables: d.tables.map((t) => ({ name: t.name, label: t.label, columns: t.columns.map((c) => ({ name: c.name, type: c.type, label: c.label, pk: !!c.pk, ref: c.ref || null })) })),
    relations: d.tables.flatMap((t) => t.columns.filter((c) => c.ref).map((c) => { const [rt, rc] = c.ref!.split('.'); return { from: `${t.name}.${c.name}`, to: `${rt}.${rc}` }; })),
  };
}

// ---------- sinh dữ liệu ẩn ----------
function mulberry32(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hash(s: string) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

function nextKey(existing: (string | number | null)[], used: Set<string>): string | number {
  const sample = existing.find((v) => v !== null);
  if (typeof sample === 'number') {
    let m = Math.max(...existing.filter((v): v is number => typeof v === 'number'));
    do { m++; } while (used.has(String(m)));
    return m;
  }
  const s = String(sample ?? 'K0');
  const mm = s.match(/^(.*?)(\d+)$/);
  const prefix = mm ? mm[1] : s;
  const width = mm ? mm[2].length : 2;
  let n = Math.max(0, ...existing.map((v) => { const x = String(v).match(/(\d+)$/); return x ? Number(x[1]) : 0; }));
  let key: string;
  do { n++; key = prefix + String(n).padStart(width, '0'); } while (used.has(key));
  return key;
}

function numericStep(vals: number[]): number {
  if (vals.every((v) => Number.isInteger(v))) {
    for (const s of [100000, 10000, 1000, 100, 10, 5]) if (vals.length >= 3 && vals.every((v) => v % s === 0)) return s;
    return 1;
  }
  if (vals.every((v) => Number.isInteger(v * 4))) return vals.every((v) => Number.isInteger(v * 2)) ? 0.5 : 0.25;
  return 0.1;
}

/**
 * Bộ dữ liệu ẩn thứ k:
 *  - giữ nguyên mọi khóa chính gốc (để các điều kiện theo mã trong đề vẫn có ý nghĩa),
 *  - xáo trộn giá trị một số cột không phải khóa giữa các bản ghi,
 *  - thêm bản ghi mới (khóa mới, giá trị lấy từ miền giá trị của cột hoặc sinh ngẫu nhiên trong khoảng),
 *  - xóa bớt một số bản ghi ở bảng không bị tham chiếu,
 *  - xáo trộn thứ tự chèn bản ghi.
 */
export function hiddenVariant(d: DbDef, k: number) {
  const rnd = mulberry32(hash(d.code) + k * 7919);
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const referenced = new Set(d.tables.flatMap((t) => t.columns.filter((c) => c.ref).map((c) => c.ref!.split('.')[0])));
  const out: { name: string; columns: ColDef[]; rows: (string | number | null)[][] }[] = [];
  const keyVals = new Map<string, (string | number | null)[]>(); // "bang.cot" -> giá trị hiện có
  for (const t of d.tables) {
    let rows = t.rows.map((r) => r.slice());
    const pkIdx = t.columns.map((c, i) => (c.pk ? i : -1)).filter((i) => i >= 0);
    const fkCols = t.columns.map((c, i) => (c.ref ? i : -1)).filter((i) => i >= 0);
    // 1) xáo trộn giá trị cột thường
    t.columns.forEach((c, ci) => {
      if (c.pk || c.ref || c.fixed) return;
      if (rnd() < 0.55) {
        const vals = rows.map((r) => r[ci]);
        for (let i = vals.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [vals[i], vals[j]] = [vals[j], vals[i]]; }
        rows.forEach((r, i) => { r[ci] = vals[i]; });
      }
    });
    // 2) xóa bớt bản ghi nếu bảng không bị tham chiếu
    if (!referenced.has(t.name) && rows.length > 5) {
      const del = 1 + Math.floor(rnd() * Math.min(3, rows.length - 4));
      for (let i = 0; i < del; i++) rows.splice(Math.floor(rnd() * rows.length), 1);
    }
    // 3) thêm bản ghi mới
    const add = 2 + Math.floor(rnd() * 3);
    const pkUsed = new Set(rows.map((r) => pkIdx.map((i) => String(r[i])).join('|')));
    for (let a = 0; a < add; a++) {
      for (let attempt = 0; attempt < 20; attempt++) {
        const nr: (string | number | null)[] = t.columns.map((c, ci) => {
          if (c.ref) return pick(keyVals.get(c.ref) ?? [null]);
          const colVals = t.rows.map((r) => r[ci]);
          if (c.pk && pkIdx.length === 1) return nextKey(colVals, new Set(rows.map((r) => String(r[ci]))));
          if (c.pk) return pick(colVals);
          const nums = colVals.filter((v): v is number => typeof v === 'number');
          if (c.type !== 'TEXT' && nums.length === colVals.length && nums.length && rnd() < 0.5) {
            const step = numericStep(nums);
            const lo = Math.min(...nums), hi = Math.max(...nums);
            const v = lo + Math.round((rnd() * (hi - lo)) / step) * step;
            return Math.round(v * 100) / 100;
          }
          if (c.type === 'TEXT') {
            const distinct = new Set(colVals.map(String));
            if (distinct.size < colVals.length && rnd() < 0.35) return `${pick(colVals)} ${k + 1}`;
          }
          return pick(colVals);
        });
        const key = pkIdx.map((i) => String(nr[i])).join('|');
        if (pkUsed.has(key)) continue;
        if (fkCols.some((i) => nr[i] === null && t.columns[i].notNull)) continue;
        pkUsed.add(key); rows.push(nr); break;
      }
    }
    // 4) xáo trộn thứ tự chèn
    for (let i = rows.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rows[i], rows[j]] = [rows[j], rows[i]]; }
    t.columns.forEach((c, ci) => { if (c.pk) keyVals.set(`${t.name}.${c.name}`, rows.map((r) => r[ci])); });
    out.push({ name: t.name, columns: t.columns, rows });
  }
  return out;
}

export function buildDatasets(d: DbDef, hiddenCount = 3) {
  return [
    { name: 'Dữ liệu công khai', seed: seedSql(d.tables), isPublic: true },
    ...Array.from({ length: hiddenCount }, (_, k) => ({ name: `Bộ kiểm thử ẩn ${k + 1}`, seed: seedSql(hiddenVariant(d, k + 1)), isPublic: false })),
  ];
}

// ---------- viết tắt khi khai báo cột ----------
export const K = (name: string, label: string, type: ColType = 'TEXT'): ColDef => ({ name, label, type, pk: true });
export const F = (name: string, label: string, ref: string, type: ColType = 'TEXT', pk = false): ColDef => ({ name, label, type, ref, notNull: true, pk });
export const T = (name: string, label: string, extra: Partial<ColDef> = {}): ColDef => ({ name, label, type: 'TEXT', ...extra });
export const I = (name: string, label: string, extra: Partial<ColDef> = {}): ColDef => ({ name, label, type: 'INTEGER', ...extra });
export const R = (name: string, label: string, extra: Partial<ColDef> = {}): ColDef => ({ name, label, type: 'REAL', ...extra });

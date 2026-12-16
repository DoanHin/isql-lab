/**
 * Sandbox thực thi SQL:
 *  - SQLite biên dịch sang WebAssembly (sql.js), chạy trong worker thread riêng biệt.
 *  - Mỗi lần chạy tạo một CSDL MỚI trong bộ nhớ từ dữ liệu khởi tạo → luôn khôi phục dữ liệu gốc.
 *  - Không có hệ thống tệp thật, không có mạng, không có extension (sql.js biên dịch không kèm load_extension).
 *  - Giới hạn thời gian (worker bị hủy nếu quá hạn), giới hạn bộ nhớ heap của worker,
 *    giới hạn kích thước CSDL (PRAGMA max_page_count) và giới hạn số dòng kết quả.
 *  - Worker không bao giờ nhận kết nối tới CSDL quản lý (PostgreSQL).
 */
import { Worker } from 'node:worker_threads';
import { createRequire } from 'node:module';
import type { ParsedStmt } from './validate.js';

const require = createRequire(import.meta.url);

function resolveSqlJs() {
  const js = require.resolve('sql.js/dist/sql-wasm.js');
  const wasm = require.resolve('sql.js/dist/sql-wasm.wasm');
  return { js, wasm };
}

const WORKER_CODE = `
const { parentPort, workerData } = require('worker_threads');
const initSqlJs = require(workerData.js);
let SQL = null;
const ready = initSqlJs({ locateFile: () => workerData.wasm }).then((s) => { SQL = s; });

function conv(v) {
  if (v instanceof Uint8Array) return '[BLOB ' + v.length + ' bytes]';
  return v;
}
function captureState(db, maxRows) {
  const out = {};
  const t = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name");
  const names = t.length ? t[0].values.map((r) => r[0]) : [];
  for (const name of names) {
    const st = db.prepare('SELECT * FROM "' + String(name).replace(/"/g, '""') + '"');
    const cols = st.getColumnNames();
    const rows = [];
    while (st.step()) { if (rows.length >= maxRows) break; rows.push(st.get().map(conv)); }
    st.free();
    out[name] = { columns: cols, rows };
  }
  return out;
}
function totalChanges(db) { return db.exec('SELECT total_changes()')[0].values[0][0]; }

function runOne(run) {
  const db = new SQL.Database();
  try {
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec(run.setup);
    db.exec('PRAGMA max_page_count = 4096;'); // ~16MB
    const res = { results: [], error: null };
    if (run.capture === 'both') res.before = captureState(db, 5000);
    for (let i = 0; i < run.statements.length; i++) {
      const s = run.statements[i];
      let st;
      try {
        st = db.prepare(s.sql);
        if (s.kind === 'select') {
          const before = totalChanges(db);
          const columns = st.getColumnNames();
          const rows = []; let truncated = false;
          while (st.step()) {
            if (rows.length >= run.maxRows) { truncated = true; break; }
            rows.push(st.get().map(conv));
          }
          st.free(); st = null;
          if (totalChanges(db) !== before) throw new Error('__READONLY__');
          res.results.push({ kind: 'select', columns, rows, truncated });
        } else {
          const before = totalChanges(db);
          while (st.step()) {}
          st.free(); st = null;
          res.results.push({ kind: s.kind, changes: totalChanges(db) - before });
        }
      } catch (e) {
        if (st) try { st.free(); } catch (_) {}
        res.error = { message: String((e && e.message) || e), index: i };
        break;
      }
    }
    if (run.capture === 'both' || run.capture === 'after') res.after = captureState(db, 5000);
    return res;
  } finally {
    db.close();
  }
}

parentPort.on('message', async (job) => {
  try {
    await ready;
    const out = job.runs.map(runOne);
    parentPort.postMessage({ id: job.id, ok: true, out });
  } catch (e) {
    parentPort.postMessage({ id: job.id, ok: false, error: String((e && e.message) || e) });
  }
});
`;

export interface RunSpec {
  setup: string;               // schema + dữ liệu (tin cậy, do hệ thống cung cấp)
  statements: ParsedStmt[];    // đã qua kiểm tra
  capture: 'none' | 'after' | 'both';
  maxRows: number;
}
export interface StmtResult { kind: string; columns?: string[]; rows?: unknown[][]; truncated?: boolean; changes?: number }
export type TableState = Record<string, { columns: string[]; rows: unknown[][] }>;
export interface RunOutput { results: StmtResult[]; error: { message: string; index: number } | null; before?: TableState; after?: TableState }

export class SandboxTimeout extends Error {}

interface Slot { worker: Worker; busy: boolean; ready: Promise<void> }
interface Pending { resolve: (v: RunOutput[]) => void; reject: (e: Error) => void; timer: NodeJS.Timeout; slot: Slot }

const POOL_SIZE = Number(process.env.SQL_WORKERS || 2);
const slots: Slot[] = [];
const queue: { runs: RunSpec[]; timeoutMs: number; resolve: (v: RunOutput[]) => void; reject: (e: Error) => void }[] = [];
const pending = new Map<number, Pending>();
let seq = 0;

function spawn(): Slot {
  const paths = resolveSqlJs();
  const worker = new Worker(WORKER_CODE, {
    eval: true,
    workerData: paths,
    resourceLimits: { maxOldGenerationSizeMb: 96, maxYoungGenerationSizeMb: 16, stackSizeMb: 4 },
  });
  const slot: Slot = { worker, busy: false, ready: Promise.resolve() };
  worker.unref();
  worker.on('message', (msg: any) => {
    const p = pending.get(msg.id);
    if (!p) return;
    clearTimeout(p.timer);
    pending.delete(msg.id);
    slot.busy = false;
    if (msg.ok) p.resolve(msg.out); else p.reject(new Error(msg.error));
    pump();
  });
  worker.on('error', (err: Error) => {
    for (const [id, p] of pending) if (p.slot === slot) { clearTimeout(p.timer); pending.delete(id); p.reject(new Error('Sandbox lỗi: ' + err.message)); }
    replace(slot);
  });
  worker.on('exit', () => { if (slots.includes(slot)) replace(slot); });
  return slot;
}

function replace(slot: Slot) {
  const i = slots.indexOf(slot);
  if (i >= 0) slots.splice(i, 1);
  try { slot.worker.terminate(); } catch { /* ignore */ }
  slots.push(spawn());
  pump();
}

function pump() {
  while (queue.length) {
    let slot = slots.find((s) => !s.busy);
    if (!slot && slots.length < POOL_SIZE) { slot = spawn(); slots.push(slot); }
    if (!slot) return;
    const job = queue.shift()!;
    const id = ++seq;
    slot.busy = true;
    const s = slot;
    const timer = setTimeout(() => {
      pending.delete(id);
      job.reject(new SandboxTimeout('Câu lệnh chạy quá thời gian cho phép và đã bị dừng.'));
      const i = slots.indexOf(s);
      if (i >= 0) slots.splice(i, 1);
      s.worker.terminate().catch(() => {});
      pump();
    }, job.timeoutMs);
    pending.set(id, { resolve: job.resolve, reject: job.reject, timer, slot: s });
    s.worker.postMessage({ id, runs: job.runs });
  }
}

export function executeRuns(runs: RunSpec[], timeoutMs = 6000): Promise<RunOutput[]> {
  return new Promise((resolve, reject) => {
    queue.push({ runs, timeoutMs, resolve, reject });
    pump();
  });
}

export async function shutdownSandbox() {
  for (const s of slots.splice(0)) await s.worker.terminate();
}

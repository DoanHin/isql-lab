import { AlertCircle, CheckCircle2, Table2 } from 'lucide-react';

export interface RunResult { ok: boolean; error: string | null; results: { kind: string; columns?: string[]; rows?: unknown[][]; truncated?: boolean; changes?: number }[]; changedTables: Record<string, { columns: string[]; rows: unknown[][] }> }

export function DataGrid({ columns, rows, max = 300 }: { columns: string[]; rows: unknown[][]; max?: number }) {
  return (
    <div className="max-h-80 overflow-auto rounded-md border border-slate-200">
      <table className="data-grid">
        <thead><tr><th className="w-8 text-slate-400">#</th>{columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
        <tbody>
          {rows.slice(0, max).map((r, i) => (
            <tr key={i} className="odd:bg-white even:bg-slate-50/60">
              <td className="text-slate-400">{i + 1}</td>
              {r.map((v, j) => <td key={j}>{v === null ? <span className="italic text-slate-400">NULL</span> : String(v)}</td>)}
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={columns.length + 1} className="py-3 text-center text-slate-400">(Không có bản ghi nào)</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

const KIND: Record<string, string> = { insert: 'INSERT', update: 'UPDATE', delete: 'DELETE' };

export default function ResultView({ result }: { result: RunResult | null }) {
  if (!result) return <div className="flex items-center gap-2 rounded-md border border-dashed border-slate-300 p-4 text-sm text-slate-400"><Table2 className="h-4 w-4" /> Kết quả thực thi sẽ hiển thị tại đây.</div>;
  return (
    <div className="space-y-3">
      {result.results.map((r, i) => r.kind === 'select' ? (
        <div key={i}>
          <div className="mb-1 text-xs font-medium text-slate-500">Kết quả SELECT {result.results.length > 1 ? `(câu lệnh ${i + 1})` : ''}: {r.rows!.length}{r.truncated ? '+' : ''} bản ghi</div>
          <DataGrid columns={r.columns!} rows={r.rows!} />
        </div>
      ) : (
        <div key={i} className="flex items-center gap-2 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700"><CheckCircle2 className="h-4 w-4" /> {KIND[r.kind]}: {r.changes} bản ghi bị ảnh hưởng.</div>
      ))}
      {Object.entries(result.changedTables || {}).map(([name, t]) => (
        <div key={name}>
          <div className="mb-1 text-xs font-medium text-teal-700">Bảng {name} sau khi thực hiện (dữ liệu được khôi phục lại ở lần chạy sau):</div>
          <DataGrid columns={t.columns} rows={t.rows} />
        </div>
      ))}
      {result.error && <div className="flex items-start gap-2 rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {result.error}</div>}
    </div>
  );
}

import { useState } from 'react';
import clsx from 'clsx';
import { DataGrid } from './ResultView';

export default function DataTables({ tables, labels }: { tables: Record<string, { columns: string[]; rows: unknown[][] }>; labels?: Record<string, string> }) {
  const names = Object.keys(tables);
  const [cur, setCur] = useState(names[0]);
  const t = tables[cur] || tables[names[0]];
  if (!names.length) return null;
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-1">
        {names.map((n) => (
          <button key={n} onClick={() => setCur(n)} className={clsx('rounded-md px-2.5 py-1 font-mono text-xs font-medium transition', (cur || names[0]) === n ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}>
            {n} <span className="opacity-70">({tables[n].rows.length})</span>
          </button>
        ))}
      </div>
      {labels?.[cur] && <div className="mb-1 text-xs text-slate-500">{labels[cur]}</div>}
      <DataGrid columns={t.columns} rows={t.rows} />
    </div>
  );
}

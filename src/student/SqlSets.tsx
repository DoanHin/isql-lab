import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Code2, Search, Table2, CheckCircle2, ArrowLeft } from 'lucide-react';
import { useApi } from '../ui/useApi';
import { ErrorBox, PageLoading, Empty } from '../ui/kit';
import { StudentHeader } from './StudentLayout';

const COLORS = ['from-brand-500 to-indigo-500', 'from-teal-500 to-emerald-500', 'from-violet-500 to-fuchsia-500', 'from-amber-500 to-orange-500', 'from-sky-500 to-cyan-500', 'from-rose-500 to-pink-500'];

export default function SqlSets() {
  const { data, error, loading, reload } = useApi<any[]>('/practice/sql/sets');
  const [q, setQ] = useState('');
  const list = (data || []).filter((s) => !q || (s.name + ' ' + s.code + ' ' + (s.description || '')).toLowerCase().includes(q.toLowerCase()));
  const solved = (data || []).reduce((s, x) => s + x.solved, 0);
  const total = (data || []).reduce((s, x) => s + x.task_count, 0);
  return (
    <div>
      <Link to="/app/practice" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600"><ArrowLeft className="h-4 w-4" /> Luyện tập</Link>
      <StudentHeader icon={<Code2 />} tone="teal" title="Thực hành SQL"
        desc={data ? `Chọn một bộ CSDL để luyện viết câu lệnh. Bạn đã giải ${solved}/${total} bài.` : 'Chọn một bộ CSDL để luyện viết câu lệnh SQL.'}
        actions={<div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input className="input w-64 rounded-full pl-9" placeholder="Tìm bộ CSDL..." value={q} onChange={(e) => setQ(e.target.value)} /></div>} />
      {loading ? <PageLoading /> : error ? <ErrorBox error={error} onRetry={reload} /> : list.length === 0 ? <Empty text={q ? 'Không tìm thấy bộ CSDL nào.' : 'Giáo viên chưa mở bộ CSDL nào để thực hành. Khi được mở, các bộ CSDL sẽ hiện ở đây.'} /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((s, i) => {
            const pct = s.task_count ? s.solved / s.task_count : 0;
            const done = s.task_count > 0 && s.solved >= s.task_count;
            return (
              <Link key={s.id} to={`/app/practice/sql/${s.id}`} className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-lg">
                <div className="flex items-start gap-3">
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${COLORS[i % COLORS.length]} text-base font-bold text-white`}>{String(i + 1).padStart(2, '0')}</div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold leading-snug text-slate-900 group-hover:text-teal-700">{s.name}</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {(s.diagram?.tables || []).map((t: any) => <span key={t.name} className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600"><Table2 className="h-3 w-3" />{t.name}</span>)}
                    </div>
                  </div>
                  {done && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />}
                </div>
                <p className="mt-3 line-clamp-2 flex-1 text-sm text-slate-500">{s.description}</p>
                <div className="mt-4 flex items-center gap-3">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${done ? 'bg-emerald-500' : 'bg-teal-500'}`} style={{ width: `${pct * 100}%` }} /></div>
                  <span className="text-xs font-semibold text-slate-600">{s.solved}/{s.task_count}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Database, Search, Table2 } from 'lucide-react';
import { useApi } from '../ui/useApi';
import { ErrorBox, PageHeader, PageLoading, Progress, Empty } from '../ui/kit';

export default function SqlSets({ mode }: { mode: 'practice' | 'browse' }) {
  const { data, error, loading, reload } = useApi<any[]>('/practice/sql/sets');
  const [q, setQ] = useState('');
  const list = (data || []).filter((s) => !q || (s.name + ' ' + s.code + ' ' + (s.description || '')).toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageHeader title={mode === 'practice' ? 'Thực hành SQL' : 'Kho cơ sở dữ liệu'}
        desc={mode === 'practice' ? 'Chọn một bộ CSDL để luyện viết câu lệnh SQL. Mỗi bộ có 15 bài tập từ cơ bản đến nâng cao.' : 'Xem mô tả, sơ đồ quan hệ, cấu trúc bảng và dữ liệu mẫu của từng bộ CSDL.'}
        actions={<div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input className="input w-64 pl-9" placeholder="Tìm bộ CSDL..." value={q} onChange={(e) => setQ(e.target.value)} /></div>} />
      {loading ? <PageLoading /> : error ? <ErrorBox error={error} onRetry={reload} /> : list.length === 0 ? <Empty text="Chưa có bộ CSDL nào." /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((s) => (
            <Link key={s.id} to={mode === 'practice' ? `/app/practice/sql/${s.id}` : `/app/databases/${s.id}`} className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600"><Database className="h-5 w-5" /></div>
                <div className="min-w-0"><div className="font-semibold group-hover:text-brand-700">{s.name}</div><div className="font-mono text-xs text-slate-400">{s.code}</div></div>
              </div>
              <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-500">{s.description}</p>
              <div className="mt-3 flex flex-wrap gap-1">
                {(s.diagram?.tables || []).map((t: any) => <span key={t.name} className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600"><Table2 className="h-3 w-3" />{t.name}</span>)}
              </div>
              {mode === 'practice' && <div className="mt-3"><div className="mb-1 flex justify-between text-xs text-slate-500"><span>Đã giải</span><span>{s.solved}/{s.task_count}</span></div><Progress tone="teal" value={s.task_count ? s.solved / s.task_count : 0} /></div>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

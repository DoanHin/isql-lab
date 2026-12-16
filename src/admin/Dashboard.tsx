import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Users, UserCheck, ListChecks, ToggleLeft, Code2, Database, ClipboardList, Activity, Radio } from 'lucide-react';
import { useApi } from '../ui/useApi';
import { ErrorBox, PageHeader, PageLoading, Stat } from '../ui/kit';
import { fmtDate } from '../api';
import { actionLabel } from './Logs';

export default function Dashboard() {
  const { data, error, loading, reload } = useApi<any>('/admin/dashboard');
  if (loading) return <PageLoading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const c = data.counts;
  return (
    <div className="space-y-5">
      <PageHeader title="Tổng quan" desc="Số liệu thực tế lấy trực tiếp từ cơ sở dữ liệu hệ thống." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Học sinh" value={c.students} icon={<Users className="h-5 w-5" />} hint={`${c.approved} đã duyệt · ${c.locked} bị khóa`} />
        <Link to="/admin/approvals"><Stat label="Chờ phê duyệt" tone="amber" value={c.pending} icon={<UserCheck className="h-5 w-5" />} hint="Bấm để phê duyệt" /></Link>
        <Stat label="Trắc nghiệm 4 lựa chọn" tone="teal" value={c.mcq} icon={<ListChecks className="h-5 w-5" />} hint={`${c.mcq_active} đang sử dụng`} />
        <Stat label="Đúng/Sai" tone="teal" value={c.tf} icon={<ToggleLeft className="h-5 w-5" />} hint={`${c.tf_active} đang sử dụng`} />
        <Stat label="Bài tập SQL" tone="emerald" value={c.sql} icon={<Code2 className="h-5 w-5" />} hint={`${c.sql_active} đã kiểm chứng & đang mở`} />
        <Stat label="Bộ CSDL" tone="slate" value={c.sets} icon={<Database className="h-5 w-5" />} />
        <Stat label="Đề kiểm tra" tone="brand" value={c.exams} icon={<ClipboardList className="h-5 w-5" />} />
        <Link to="/admin/monitor"><Stat label="Đang làm bài" tone="rose" value={c.in_exam} icon={<Radio className="h-5 w-5" />} hint={`${c.practice} lượt luyện tập`} /></Link>
      </div>
      <div className="grid gap-5 xl:grid-cols-[3fr_2fr]">
        <div className="card p-5">
          <div className="mb-3 font-semibold">Phân bố điểm kiểm tra (quy về thang 10)</div>
          <div className="h-72"><ResponsiveContainer><BarChart data={data.distribution}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="range" /><YAxis allowDecimals={false} /><Tooltip formatter={(v: any) => [v, 'Số bài']} labelFormatter={(l) => `Khoảng điểm ${l}`} /><Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </div>
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between font-semibold"><span className="flex items-center gap-2"><Activity className="h-4 w-4" /> Hoạt động gần đây</span><Link to="/admin/logs" className="text-xs font-normal text-brand-600">Xem tất cả</Link></div>
          <ul className="divide-y text-sm">
            {data.recent.length === 0 && <li className="py-4 text-slate-400">Chưa có hoạt động.</li>}
            {data.recent.map((r: any, i: number) => <li key={i} className="py-2"><div><b>{r.who || 'Hệ thống'}</b> · {actionLabel(r.action)} {r.target && <span className="text-slate-500">– {r.target}</span>}</div><div className="text-xs text-slate-400">{fmtDate(r.created_at)}</div></li>)}
          </ul>
        </div>
      </div>
      <div className="card p-5">
        <div className="mb-3 font-semibold">Số câu hỏi theo chủ đề</div>
        <div className="h-80"><ResponsiveContainer><BarChart data={data.byTopic} layout="vertical" margin={{ left: 30 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="name" width={220} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="mcq" name="Trắc nghiệm" stackId="a" fill="#2563eb" /><Bar dataKey="tf" name="Đúng/Sai" stackId="a" fill="#0d9488" /></BarChart></ResponsiveContainer></div>
      </div>
    </div>
  );
}

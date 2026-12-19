import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useApi } from '../ui/useApi';
import { BarChart3 } from 'lucide-react';
import { Badge, Empty, ErrorBox, PageLoading, Progress } from '../ui/kit';
import { StudentHeader } from './StudentLayout';
import { fmtDate, fmtNum } from '../api';

const SUBMIT: Record<string, string> = { manual: 'Tự nộp', timeout: 'Hết giờ', violation: 'Khóa do vi phạm', teacher: 'GV thu bài' };

export default function Results() {
  const { data, error, loading, reload } = useApi<any>('/student/results');
  if (loading) return <PageLoading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const chart = data.byTopic.map((t: any) => ({ name: t.name.length > 18 ? t.name.slice(0, 17) + '…' : t.name, full: t.name, rate: t.answered ? Math.round((t.correct / t.answered) * 100) : 0, answered: t.answered }));
  return (
    <div className="space-y-5">
      <StudentHeader icon={<BarChart3 />} tone="amber" title="Kết quả học tập" desc="Tổng hợp luyện tập và kiểm tra của bạn." />
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 font-semibold">Bài kiểm tra</div>
        {!data.exams.length ? <Empty text="Bạn chưa làm bài kiểm tra nào." /> : (
          <div className="overflow-x-auto"><table className="table-std"><thead><tr><th>Bài kiểm tra</th><th>Mã đề</th><th>Nộp lúc</th><th>Hình thức</th><th>Vi phạm</th><th>Điểm</th><th></th></tr></thead>
            <tbody>{data.exams.map((e: any) => (
              <tr key={e.id}><td className="font-medium">{e.title}</td><td>{e.variant_code}</td><td>{fmtDate(e.submitted_at)}</td><td>{SUBMIT[e.submit_type] || '—'}</td><td>{e.violation_count}</td>
                <td>{e.final_score !== null ? <b>{fmtNum(e.final_score)}/{fmtNum(e.total_points)}</b> : <Badge>Chưa công bố</Badge>}</td>
                <td>{(e.results_published || e.show_score_after_submit) && <Link className="text-brand-600 hover:underline" to={`/app/exams/review/${e.id}`}>Chi tiết</Link>}</td></tr>
            ))}</tbody></table></div>
        )}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 font-semibold">Tỷ lệ đúng theo chủ đề (lý thuyết)</div>
          {!chart.length ? <Empty text="Chưa có dữ liệu luyện tập lý thuyết." /> : (
            <div className="h-72"><ResponsiveContainer><BarChart data={chart} layout="vertical" margin={{ left: 20 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" domain={[0, 100]} unit="%" /><YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 11 }} /><Tooltip formatter={(v: any) => `${v}%`} labelFormatter={(_l, p: any) => p?.[0]?.payload?.full} /><Bar dataKey="rate" name="Tỷ lệ đúng" fill="#0d9488" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer></div>
          )}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 font-semibold">Tiến độ SQL theo bộ CSDL</div>
          <div className="max-h-72 space-y-2 overflow-y-auto pr-2 text-sm">
            {data.sqlBySet.map((s: any) => <div key={s.name}><div className="mb-0.5 flex justify-between"><span>{s.name}</span><span className="text-slate-500">{s.solved}/{s.total}</span></div><Progress tone="teal" value={s.total ? s.solved / s.total : 0} /></div>)}
          </div>
        </div>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 font-semibold">Lịch sử phiên luyện tập</div>
        {!data.sessions.length ? <Empty text="Chưa có phiên luyện tập." /> : (
          <div className="overflow-x-auto"><table className="table-std"><thead><tr><th>Bắt đầu</th><th>Loại</th><th>Số câu</th><th>Điểm đạt</th><th>Trạng thái</th></tr></thead>
            <tbody>{data.sessions.map((s: any) => <tr key={s.id}><td>{fmtDate(s.started_at)}</td><td>{s.kind === 'mcq' ? 'Trắc nghiệm' : 'Đúng/Sai'}</td><td>{s.total}</td><td>{s.completed ? fmtNum(s.correct) : '—'}</td><td>{s.completed ? <Badge tone="emerald">Hoàn thành</Badge> : <Badge>Chưa kết thúc</Badge>}</td></tr>)}</tbody></table></div>
        )}
      </div>
    </div>
  );
}

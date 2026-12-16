import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line } from 'recharts';
import { useApi } from '../ui/useApi';
import { Empty, ErrorBox, PageHeader, PageLoading } from '../ui/kit';
import { fmtDate, fmtNum, SKILL_LABEL } from '../api';

export default function PracticeStats() {
  const classes = useApi<any[]>('/admin/classes');
  const [classId, setClassId] = useState('');
  const { data, error, loading, reload } = useApi<any>(`/admin/practice-stats?classId=${classId}`);
  return (
    <div className="space-y-5">
      <PageHeader title="Thống kê luyện tập" desc="Mức độ luyện tập của học sinh theo chủ đề, kỹ năng SQL và theo thời gian."
        actions={<select className="input w-40" value={classId} onChange={(e) => setClassId(e.target.value)}><option value="">Tất cả lớp</option>{classes.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>} />
      {loading ? <PageLoading /> : error ? <ErrorBox error={error} onRetry={reload} /> : <>
        <div className="grid gap-5 xl:grid-cols-3">
          <div className="card p-5"><div className="mb-3 font-semibold">Lượt trả lời 14 ngày qua</div>
            {!data.daily.length ? <Empty text="Chưa có dữ liệu." /> : <div className="h-60"><ResponsiveContainer><LineChart data={data.daily}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="day" /><YAxis allowDecimals={false} /><Tooltip formatter={(v: any) => [v, 'Lượt']} /><Line dataKey="n" stroke="#2563eb" strokeWidth={2} /></LineChart></ResponsiveContainer></div>}</div>
          <div className="card p-5"><div className="mb-3 font-semibold">Tỷ lệ đúng theo chủ đề</div>
            {!data.byTopic.length ? <Empty text="Chưa có dữ liệu." /> : <div className="h-60"><ResponsiveContainer><BarChart data={data.byTopic.map((t: any) => ({ ...t, rate: Math.round((t.correct / t.answered) * 100) }))} layout="vertical"><XAxis type="number" domain={[0, 100]} unit="%" /><YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="rate" name="Tỷ lệ đúng (%)" fill="#0d9488" /></BarChart></ResponsiveContainer></div>}</div>
          <div className="card p-5"><div className="mb-3 font-semibold">Kỹ năng SQL</div>
            {!data.bySkill.length ? <Empty text="Chưa có dữ liệu." /> : <table className="table-std"><thead><tr><th>Kỹ năng</th><th>Lượt kiểm tra</th><th>Tỷ lệ đúng</th></tr></thead><tbody>{data.bySkill.map((s: any) => <tr key={s.skill}><td>{SKILL_LABEL[s.skill]}</td><td>{s.checks}</td><td>{fmtNum((s.correct / s.checks) * 100, 0)}%</td></tr>)}</tbody></table>}</div>
        </div>
        <div className="card overflow-x-auto p-0"><table className="table-std">
          <thead><tr><th>Lớp</th><th>STT</th><th>Họ và tên</th><th>Phiên lý thuyết</th><th>Câu đã làm</th><th>Tỷ lệ đúng</th><th>Bài SQL đã giải</th><th>Lượt kiểm tra SQL</th><th>Hoạt động gần nhất</th></tr></thead>
          <tbody>{data.students.map((s: any) => <tr key={s.id}><td>{s.class_name}</td><td>{s.seq_no}</td><td className="font-medium">{s.full_name}</td><td>{s.sessions}</td><td>{s.answered}</td><td>{s.answered ? fmtNum((s.correct / s.answered) * 100, 0) + '%' : '—'}</td><td>{s.sql_solved}</td><td>{s.sql_checks}</td><td className="text-xs">{fmtDate(s.last_active)}</td></tr>)}</tbody>
        </table>{!data.students.length && <Empty text="Chưa có học sinh được duyệt." />}</div>
      </>}
    </div>
  );
}

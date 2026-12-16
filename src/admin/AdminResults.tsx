import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, RefreshCw } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { download, post, fmtDate, fmtNum } from '../api';
import { useApi } from '../ui/useApi';
import { Badge, Empty, ErrorBox, PageHeader, PageLoading, Stat } from '../ui/kit';
import { useToast } from '../ui/toast';
import AttemptDetail from './AttemptDetail';

export default function AdminResults() {
  const toast = useToast();
  const [sp, setSp] = useSearchParams();
  const exams = useApi<any[]>('/admin/exams');
  const classes = useApi<any[]>('/admin/classes');
  const examId = sp.get('exam') || '';
  const [classId, setClassId] = useState('');
  const [q, setQ] = useState(''); const [qq, setQq] = useState('');
  const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const qs = `examId=${examId}&classId=${classId}&q=${encodeURIComponent(qq)}&from=${from}&to=${to}`;
  const { data, error, loading, reload } = useApi<any>(`/admin/results?${qs}`);
  const [detail, setDetail] = useState<string | null>(null);
  const rows = data?.rows || [];
  const dist = Array.from({ length: 10 }, (_, i) => ({ range: `${i}–${i + 1}`, count: rows.filter((r: any) => { const s = (Number(r.final_score) / Number(r.total_points)) * 10; return s >= i && (i === 9 ? s <= 10 : s < i + 1); }).length }));
  const regradeAll = async () => { if (!examId || !window.confirm('Chấm lại toàn bộ bài của đề này?')) return; try { const r = await post(`/admin/exams/${examId}/regrade-all`, { reason: 'Chấm lại toàn bộ' }); toast(`Đã chấm lại ${r.regraded} bài.`, 'success'); reload(); } catch (e: any) { toast(e.message, 'error'); } };
  return (
    <div className="space-y-4">
      <PageHeader title="Kết quả kiểm tra" desc="Xem, chấm lại, điều chỉnh có lý do và xuất bảng điểm Excel (sắp xếp theo lớp và STT)."
        actions={<>{examId && <button className="btn-outline" onClick={regradeAll}><RefreshCw className="h-4 w-4" /> Chấm lại cả đề</button>}<button className="btn-primary" onClick={() => download(`/admin/results/export?${qs}`).catch((e) => toast(e.message, 'error'))}><Download className="h-4 w-4" /> Xuất Excel</button></>} />
      <div className="card flex flex-wrap gap-2 p-3">
        <select className="input w-72" value={examId} onChange={(e) => setSp(e.target.value ? { exam: e.target.value } : {})}><option value="">Mọi bài kiểm tra</option>{exams.data?.filter((e) => e.status === 'released').map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</select>
        <select className="input w-36" value={classId} onChange={(e) => setClassId(e.target.value)}><option value="">Mọi lớp</option>{classes.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <form onSubmit={(e) => { e.preventDefault(); setQq(q); }}><input className="input w-56" placeholder="Tên học sinh" value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => setQq(q)} /></form>
        <input type="date" className="input w-40" value={from} onChange={(e) => setFrom(e.target.value)} title="Từ ngày" /><input type="date" className="input w-40" value={to} onChange={(e) => setTo(e.target.value)} title="Đến ngày" />
      </div>
      {loading ? <PageLoading /> : error ? <ErrorBox error={error} onRetry={reload} /> : <>
        {data.stats && <div className="grid gap-3 sm:grid-cols-5">
          <Stat label="Số bài" value={data.stats.count} /><Stat label="Điểm TB (thang 10)" tone="teal" value={fmtNum(data.stats.avg)} /><Stat label="Cao nhất" tone="emerald" value={fmtNum(data.stats.max)} /><Stat label="Thấp nhất" tone="rose" value={fmtNum(data.stats.min)} /><Stat label="Tỷ lệ ≥ 5" tone="amber" value={`${fmtNum(data.stats.passRate * 100, 1)}%`} />
        </div>}
        {rows.length > 0 && <div className="card p-4"><div className="mb-2 font-semibold">Phổ điểm (thang 10)</div><div className="h-56"><ResponsiveContainer><BarChart data={dist}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="range" /><YAxis allowDecimals={false} /><Tooltip formatter={(v: any) => [v, 'Số bài']} /><Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></div>}
        <div className="card overflow-x-auto"><table className="table-std">
          <thead><tr><th>Lớp</th><th>STT</th><th>Họ và tên</th>{!examId && <th>Bài kiểm tra</th>}<th>Mã đề</th><th>TN</th><th>Đ/S</th><th>SQL</th><th>Trước xử lý</th><th>Vi phạm</th><th>Trừ</th><th>Điều chỉnh</th><th>Điểm cuối</th><th>Nộp lúc</th><th>Trạng thái</th></tr></thead>
          <tbody>{rows.map((r: any) => (
            <tr key={r.id} className="cursor-pointer" onClick={() => setDetail(r.id)}>
              <td>{r.class_name}</td><td>{r.seq_no}</td><td className="font-medium">{r.full_name || r.username}</td>{!examId && <td className="text-xs">{r.title}</td>}<td>{r.variant_code}</td>
              <td>{fmtNum(r.mcq_score)}</td><td>{fmtNum(r.tf_score)}</td><td>{fmtNum(r.sql_score)}</td><td>{fmtNum(r.raw_score)}</td><td>{r.violation_count}</td><td>{fmtNum(Number(r.penalty_rate) * 100, 0)}%</td><td>{Number(r.manual_adjustment) ? fmtNum(r.manual_adjustment) : ''}</td>
              <td className="font-bold text-brand-700">{fmtNum(r.final_score)}</td><td className="whitespace-nowrap text-xs">{fmtDate(r.submitted_at)}</td><td><Badge tone={r.status === 'locked' ? 'rose' : 'slate'}>{r.submit_label || r.status_label}</Badge></td>
            </tr>
          ))}</tbody></table>{!rows.length && <Empty text="Chưa có bài làm phù hợp bộ lọc." />}</div>
      </>}
      <AttemptDetail id={detail} onClose={() => setDetail(null)} onChanged={reload} />
    </div>
  );
}

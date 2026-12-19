import { Link, useNavigate } from 'react-router-dom';
import { Plus, Radio, BarChart3, Pencil } from 'lucide-react';
import { useApi } from '../ui/useApi';
import { Badge, Empty, ErrorBox, PageHeader, PageLoading } from '../ui/kit';
import { fmtDate, fmtNum } from '../api';

export const PHASE_TONE: Record<string, any> = { draft: 'slate', scheduled: 'amber', ongoing: 'emerald', ended: 'rose', published: 'violet' };
export const KIND_LABEL: Record<string, string> = { regular: 'Thường xuyên', midterm: 'Giữa kỳ', final: 'Cuối kỳ', mock: 'Kiểm tra thử', practical: 'Thực hành' };

export default function ExamList() {
  const nav = useNavigate();
  const { data, error, loading, reload } = useApi<any[]>('/admin/exams');
  return (
    <div>
      <PageHeader title="Quản lý đề kiểm tra" desc="Tạo đề theo ma trận; mỗi học sinh nhận một đề riêng tương đương khi bắt đầu làm bài." actions={<Link to="/admin/exams/new" className="btn-primary"><Plus className="h-4 w-4" /> Tạo đề kiểm tra</Link>} />
      {loading ? <PageLoading /> : error ? <ErrorBox error={error} onRetry={reload} /> : !data!.length ? <Empty text="Chưa có đề kiểm tra nào." /> : (
        <div className="card overflow-x-auto"><table className="table-std">
          <thead><tr><th>Tên bài kiểm tra</th><th>Loại</th><th>Lớp</th><th>Mở – đóng</th><th>Thời gian</th><th>Tổng điểm</th><th>Lượt làm</th><th>Trạng thái</th><th></th></tr></thead>
          <tbody>{data!.map((e) => (
            <tr key={e.id} className="cursor-pointer" onClick={() => nav(`/admin/exams/${e.id}`)}>
              <td className="font-medium text-brand-700">{e.title}</td><td>{KIND_LABEL[e.kind]}</td><td className="text-xs">{e.classes || '—'}</td>
              <td className="whitespace-nowrap text-xs">{fmtDate(e.open_at)}<br />{fmtDate(e.close_at)}{e.custom_classes > 0 && <div className="text-[11px] text-teal-700">{e.custom_classes} lớp có giờ riêng</div>}</td><td>{e.duration_minutes} phút</td><td>{fmtNum(e.total_points)}</td>
              <td>{e.attempts}{e.in_progress ? <span className="text-emerald-600"> ({e.in_progress} đang làm)</span> : ''}</td><td><Badge tone={PHASE_TONE[e.phase]}>{e.phase_label}</Badge></td>
              <td className="whitespace-nowrap" onClick={(ev) => ev.stopPropagation()}>
                <Link className="btn-ghost btn-sm" title="Sửa" to={`/admin/exams/${e.id}`}><Pencil className="h-4 w-4" /></Link>
                {e.status === 'released' && <><Link className="btn-ghost btn-sm" title="Giám sát" to={`/admin/monitor?exam=${e.id}`}><Radio className="h-4 w-4" /></Link><Link className="btn-ghost btn-sm" title="Kết quả" to={`/admin/results?exam=${e.id}`}><BarChart3 className="h-4 w-4" /></Link></>}
              </td>
            </tr>
          ))}</tbody></table></div>
      )}
    </div>
  );
}

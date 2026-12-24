import { useState } from 'react';
import { useApi } from '../ui/useApi';
import { Badge, Empty, ErrorBox, PageHeader, PageLoading } from '../ui/kit';
import { fmtDate } from '../api';

const LABELS: Record<string, string> = {
  'admin.login': 'Giáo viên đăng nhập', 'student.login': 'Đăng nhập', 'login.failed': 'Đăng nhập thất bại', 'student.register': 'Đăng ký tài khoản', 'password.change': 'Đổi mật khẩu',
  'student.approve': 'Phê duyệt tài khoản', 'student.reject': 'Từ chối tài khoản', 'student.lock': 'Khóa tài khoản', 'student.unlock': 'Mở khóa tài khoản', 'student.update': 'Sửa thông tin học sinh', 'student.reset_password': 'Đặt lại mật khẩu', 'student.delete': 'Xóa học sinh', 'student.export': 'Xuất danh sách học sinh',
  'exam.start': 'Bắt đầu làm bài', 'exam.submit': 'Nộp bài', 'exam.locked_violation': 'Bị khóa bài do vi phạm', 'exam.create': 'Tạo đề', 'exam.update': 'Sửa đề', 'exam.delete': 'Xóa đề', 'exam.release': 'Phát hành đề', 'exam.unrelease': 'Thu hồi đề', 'exam.publish_results': 'Công bố kết quả', 'exam.unpublish_results': 'Ẩn kết quả', 'exam.duplicate': 'Nhân bản đề', 'exam.regrade_all': 'Chấm lại cả đề', 'exam.grant_retake': 'Cho phép làm lại', 'results.export': 'Xuất kết quả',
  'attempt.regrade': 'Chấm lại bài', 'attempt.adjust_score': 'Điều chỉnh điểm', 'attempt.adjust_penalty': 'Điều chỉnh mức trừ', 'attempt.force_submit': 'Thu bài', 'attempt.reopen': 'Mở lại bài', 'violation.void': 'Hủy vi phạm',
  'question.create': 'Thêm câu hỏi', 'question.update': 'Sửa câu hỏi', 'question.delete': 'Xóa câu hỏi', 'question.import': 'Nhập câu hỏi', 'question.export': 'Xuất câu hỏi', 'question.duplicate': 'Nhân bản câu hỏi', 'question.status': 'Đổi trạng thái câu hỏi',
  'dbset.create': 'Thêm bộ CSDL', 'dbset.update': 'Sửa bộ CSDL', 'dbset.delete': 'Xóa bộ CSDL', 'sqltask.create': 'Thêm bài SQL', 'sqltask.update': 'Sửa bài SQL', 'sqltask.delete': 'Xóa bài SQL', 'sqltask.status': 'Đổi trạng thái bài SQL', 'sqltask.verify_all': 'Kiểm chứng bài SQL',
  'testcase.create': 'Thêm bộ test', 'testcase.update': 'Sửa bộ test', 'testcase.delete': 'Xóa bộ test', 'testcase.generate': 'Sinh bộ test ẩn',
  'camera.on': 'Yêu cầu bật camera', 'camera.off': 'Tắt yêu cầu camera',
  'class.create': 'Thêm lớp', 'class.delete': 'Xóa lớp', 'topic.create': 'Thêm chủ đề', 'topic.update': 'Sửa chủ đề', 'settings.update': 'Cập nhật cài đặt',
};
export const actionLabel = (a: string) => LABELS[a] || a;

export default function Logs() {
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const [qq, setQq] = useState('');
  const { data, error, loading, reload } = useApi<any[]>(`/admin/logs?role=${role}&q=${encodeURIComponent(qq)}`);
  return (
    <div>
      <PageHeader title="Lịch sử hoạt động" desc="Ghi nhận các thao tác quan trọng của giáo viên và học sinh (500 bản ghi gần nhất)." />
      <div className="card mb-4 flex flex-wrap gap-2 p-3">
        <select className="input w-48" value={role} onChange={(e) => setRole(e.target.value)}><option value="">Tất cả vai trò</option><option value="admin">Giáo viên</option><option value="student">Học sinh</option></select>
        <form onSubmit={(e) => { e.preventDefault(); setQq(q); }} className="flex gap-2"><input className="input w-72" placeholder="Tìm theo thao tác, đối tượng, tài khoản" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn-outline">Lọc</button></form>
      </div>
      {loading ? <PageLoading /> : error ? <ErrorBox error={error} onRetry={reload} /> : !data!.length ? <Empty text="Không có bản ghi." /> : (
        <div className="card overflow-x-auto"><table className="table-std">
          <thead><tr><th>Thời gian</th><th>Người thực hiện</th><th>Thao tác</th><th>Đối tượng</th><th>Chi tiết</th><th>IP</th></tr></thead>
          <tbody>{data!.map((l) => (
            <tr key={l.id}><td className="whitespace-nowrap">{fmtDate(l.created_at)}</td><td>{l.full_name || l.username || '—'} {l.actor_role && <Badge tone={l.actor_role === 'admin' ? 'violet' : 'slate'}>{l.actor_role === 'admin' ? 'GV' : 'HS'}</Badge>}</td>
              <td>{actionLabel(l.action)}</td><td className="max-w-xs truncate">{l.target}</td><td className="max-w-xs truncate font-mono text-xs text-slate-500" title={l.detail ? JSON.stringify(l.detail) : ''}>{l.detail ? JSON.stringify(l.detail) : ''}</td><td className="text-xs text-slate-500">{l.ip}</td></tr>
          ))}</tbody></table></div>
      )}
    </div>
  );
}

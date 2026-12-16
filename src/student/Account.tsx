import { useAuth } from '../auth';
import { PageHeader } from '../ui/kit';
import ChangePassword from '../components/ChangePassword';

export default function Account() {
  const { user } = useAuth();
  const rows = [['Họ và tên', user?.full_name], ['Lớp', user?.class_name], ['Số thứ tự', user?.seq_no], ['Tên đăng nhập', user?.username], ['Vai trò', user?.role === 'admin' ? 'Giáo viên (quản trị)' : 'Học sinh']];
  return (
    <div>
      <PageHeader title="Thông tin tài khoản" desc="Nếu thông tin cá nhân chưa đúng, hãy liên hệ giáo viên để chỉnh sửa." />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5"><div className="mb-3 font-semibold">Thông tin cá nhân</div>
          <dl className="divide-y text-sm">{rows.map(([k, v]) => <div key={String(k)} className="flex justify-between py-2"><dt className="text-slate-500">{k}</dt><dd className="font-medium">{v ?? '—'}</dd></div>)}</dl>
        </div>
        <div className="card p-5"><div className="mb-3 font-semibold">Đổi mật khẩu</div><ChangePassword admin={user?.role === 'admin'} /></div>
      </div>
    </div>
  );
}

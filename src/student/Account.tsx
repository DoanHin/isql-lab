import { useAuth } from '../auth';
import { UserCircle2 } from 'lucide-react';
import { Avatar, StudentHeader } from './StudentLayout';
import ChangePassword from '../components/ChangePassword';

export default function Account() {
  const { user } = useAuth();
  const rows = [['Họ và tên', user?.full_name], ['Lớp', user?.class_name], ['Số thứ tự', user?.seq_no], ['Tên đăng nhập', user?.username], ['Vai trò', user?.role === 'admin' ? 'Giáo viên (quản trị)' : 'Học sinh']];
  return (
    <div>
      <StudentHeader icon={<UserCircle2 />} title="Thông tin tài khoản" desc="Nếu thông tin cá nhân chưa đúng, hãy liên hệ giáo viên để chỉnh sửa." />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4 flex items-center gap-4"><Avatar name={user?.full_name || user?.username} size={56} /><div><div className="text-lg font-bold">{user?.full_name || user?.username}</div><div className="text-sm text-slate-500">@{user?.username}</div></div></div>
          <dl className="divide-y text-sm">{rows.map(([k, v]) => <div key={String(k)} className="flex justify-between py-2"><dt className="text-slate-500">{k}</dt><dd className="font-medium">{v ?? '—'}</dd></div>)}</dl>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-3 font-bold">Đổi mật khẩu</div><ChangePassword admin={user?.role === 'admin'} /></div>
      </div>
    </div>
  );
}

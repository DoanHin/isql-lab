import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, UserCheck, Users, Library, Database, FileText, MonitorSmartphone, Award, Activity, History, Settings, Eye, LogOut, Menu } from 'lucide-react';
import { useState } from 'react';
import clsx from 'clsx';
import { useAuth } from '../auth';
import { Logo } from '../ui/kit';
import CameraAlerts from './CameraAlerts';

const NAV = [
  { to: '/admin', label: 'Tổng quan', icon: LayoutDashboard, end: true },
  { to: '/admin/approvals', label: 'Phê duyệt tài khoản', icon: UserCheck },
  { to: '/admin/students', label: 'Quản lý học sinh', icon: Users },
  { to: '/admin/questions', label: 'Ngân hàng câu hỏi', icon: Library },
  { to: '/admin/databases', label: 'Quản lý CSDL', icon: Database },
  { to: '/admin/exams', label: 'Quản lý đề kiểm tra', icon: FileText },
  { to: '/admin/monitor', label: 'Giám sát phòng thi', icon: MonitorSmartphone },
  { to: '/admin/results', label: 'Kết quả kiểm tra', icon: Award },
  { to: '/admin/practice', label: 'Thống kê luyện tập', icon: Activity },
  { to: '/admin/logs', label: 'Lịch sử hoạt động', icon: History },
  { to: '/admin/settings', label: 'Cài đặt', icon: Settings },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const side = (
    <aside className="flex h-full w-64 flex-col bg-navy-900 text-slate-300">
      <div className="border-b border-white/10 px-5 py-4"><Logo size={36} dark /><div className="mt-1 text-[11px] uppercase tracking-wider text-slate-400">Trang quản trị giáo viên</div></div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)} className={({ isActive }) => clsx('flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition', isActive ? 'bg-gradient-to-r from-brand-600 to-teal-600 font-medium text-white shadow' : 'hover:bg-white/5 hover:text-white')}>
            <n.icon className="h-4 w-4" /> {n.label}
          </NavLink>
        ))}
        <div className="my-2 border-t border-white/10" />
        <NavLink to="/app" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-white/5 hover:text-white"><Eye className="h-4 w-4" /> Xem giao diện học sinh</NavLink>
        <button onClick={async () => { await logout(); nav('/login'); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-white/5 hover:text-white"><LogOut className="h-4 w-4" /> Đăng xuất</button>
      </nav>
      <div className="border-t border-white/10 px-5 py-3 text-xs text-slate-400">Đăng nhập: <span className="font-medium text-slate-200">{user?.username}</span></div>
    </aside>
  );
  return (
    <div className="flex min-h-screen bg-slate-50">
      <div className="sticky top-0 hidden h-screen lg:block">{side}</div>
      {open && <div className="fixed inset-0 z-40 flex lg:hidden"><div className="h-full">{side}</div><div className="flex-1 bg-black/40" onClick={() => setOpen(false)} /></div>}
      <div className="min-w-0 flex-1">
        <div className="flex h-12 items-center border-b bg-white px-4 lg:hidden"><button onClick={() => setOpen(true)}><Menu className="h-5 w-5" /></button><span className="ml-3 font-semibold">Quản trị iSQL Lab</span></div>
        <CameraAlerts />
        <main className="mx-auto max-w-[1400px] p-4 lg:p-6"><Outlet /></main>
      </div>
    </div>
  );
}

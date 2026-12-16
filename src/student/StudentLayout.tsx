import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Home, BookOpenCheck, ClipboardCheck, Database, BarChart3, UserCircle2, LogOut, ShieldCheck } from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../auth';
import { Logo } from '../ui/kit';

const NAV = [
  { to: '/app', label: 'Trang chủ', icon: Home, end: true },
  { to: '/app/practice', label: 'Luyện tập', icon: BookOpenCheck },
  { to: '/app/exams', label: 'Kiểm tra', icon: ClipboardCheck },
  { to: '/app/databases', label: 'Kho CSDL', icon: Database },
  { to: '/app/results', label: 'Kết quả học tập', icon: BarChart3 },
  { to: '/app/account', label: 'Tài khoản', icon: UserCircle2 },
];

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
          <NavLink to="/app"><Logo size={36} /></NavLink>
          <nav className="ml-4 hidden flex-1 items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => clsx('flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition', isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100')}>
                <n.icon className="h-4 w-4" /> {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            {user?.role === 'admin' && <NavLink to="/admin" className="btn-sm btn bg-navy-900 text-white hover:bg-navy-800"><ShieldCheck className="h-4 w-4" /> Về trang quản trị</NavLink>}
            <div className="hidden text-right text-sm sm:block">
              <div className="font-semibold text-slate-800">{user?.full_name || user?.username}</div>
              <div className="text-xs text-slate-500">{user?.role === 'admin' ? 'Xem với vai trò giáo viên' : `Lớp ${user?.class_name} · STT ${user?.seq_no}`}</div>
            </div>
            <button className="btn-ghost btn-sm" title="Đăng xuất" onClick={async () => { await logout(); nav('/login'); }}><LogOut className="h-4 w-4" /></button>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto border-t px-2 py-1 lg:hidden">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => clsx('flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium', isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600')}>
              <n.icon className="h-3.5 w-3.5" /> {n.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6"><Outlet /></main>
    </div>
  );
}

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Home, BookOpenCheck, ClipboardCheck, BarChart3, UserCircle2, LogOut, ShieldCheck, ChevronDown } from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../auth';
import { Logo } from '../ui/kit';

const NAV = [
  { to: '/app', label: 'Trang chủ', short: 'Trang chủ', icon: Home, end: true },
  { to: '/app/practice', label: 'Luyện tập', short: 'Luyện tập', icon: BookOpenCheck },
  { to: '/app/exams', label: 'Kiểm tra', short: 'Kiểm tra', icon: ClipboardCheck },
  { to: '/app/results', label: 'Kết quả học tập', short: 'Kết quả', icon: BarChart3 },
];

export function initials(name?: string | null) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts.length === 1 ? parts[0].slice(0, 2) : parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Avatar({ name, size = 36 }: { name?: string | null; size?: number }) {
  return (
    <div className="flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-teal-500 font-semibold text-white ring-2 ring-white"
      style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials(name)}</div>
  );
}

/** Tiêu đề trang dùng chung cho các trang học sinh. */
export function StudentHeader({ title, desc, icon, actions, tone = 'brand' }: { title: ReactNode; desc?: ReactNode; icon?: ReactNode; actions?: ReactNode; tone?: 'brand' | 'teal' | 'violet' | 'amber' }) {
  const bg: Record<string, string> = {
    brand: 'from-brand-600 to-brand-500', teal: 'from-teal-600 to-teal-500', violet: 'from-violet-600 to-indigo-500', amber: 'from-amber-500 to-orange-500',
  };
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        {icon && <div className={clsx('flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg shadow-brand-500/20 [&>svg]:h-6 [&>svg]:w-6', bg[tone])}>{icon}</div>}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {desc && <p className="mt-0.5 text-sm text-slate-500">{desc}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);
  const name = user?.full_name || user?.username;
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 transition hover:bg-slate-100">
        <Avatar name={name} />
        <div className="hidden text-left leading-tight sm:block">
          <div className="max-w-[180px] truncate text-sm font-semibold text-slate-800">{name}</div>
          <div className="text-xs text-slate-500">{user?.role === 'admin' ? 'Giáo viên' : `Lớp ${user?.class_name} · STT ${user?.seq_no}`}</div>
        </div>
        <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b bg-slate-50 px-4 py-3">
            <div className="truncate font-semibold">{name}</div>
            <div className="truncate text-xs text-slate-500">@{user?.username}</div>
          </div>
          <div className="p-1.5 text-sm">
            <NavLink to="/app/account" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100"><UserCircle2 className="h-4 w-4" /> Tài khoản & mật khẩu</NavLink>
            {user?.role === 'admin' && <NavLink to="/admin" className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100"><ShieldCheck className="h-4 w-4" /> Về trang quản trị</NavLink>}
            <button onClick={async () => { await logout(); nav('/login'); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-rose-600 hover:bg-rose-50"><LogOut className="h-4 w-4" /> Đăng xuất</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudentLayout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="min-h-screen bg-slate-50 bg-[radial-gradient(ellipse_80%_40%_at_50%_-10%,rgba(59,130,246,0.10),transparent)]">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
          <NavLink to="/app" className="shrink-0"><Logo size={36} /></NavLink>
          <nav className="hidden flex-1 items-center justify-center gap-1 md:flex">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => clsx('flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition',
                isActive ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')}>
                <n.icon className="h-4 w-4" /> {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto md:ml-0"><UserMenu /></div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 md:pb-12"><Outlet /></main>

      {/* Thanh điều hướng dưới cùng cho điện thoại */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {[...NAV, { to: '/app/account', short: 'Tài khoản', label: 'Tài khoản', icon: UserCircle2, end: false }].map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => clsx('flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium', isActive ? 'text-brand-600' : 'text-slate-500')}>
            {({ isActive }) => <>
              <span className={clsx('flex h-7 w-12 items-center justify-center rounded-full transition', isActive && 'bg-brand-50')}><n.icon className="h-5 w-5" /></span>
              {n.short}
            </>}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

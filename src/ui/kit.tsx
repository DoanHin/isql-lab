import { useEffect, type ReactNode } from 'react';
import { Loader2, X, Inbox } from 'lucide-react';
import clsx from 'clsx';

export function Logo({ size = 40, dark = false }: { size?: number; dark?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <img src="/logo.svg" width={size} height={size} alt="iSQL Lab" className="shrink-0" />
      <div className="leading-tight">
        <div className={clsx('font-bold tracking-tight', dark ? 'text-white' : 'text-slate-900')} style={{ fontSize: size * 0.45 }}>
          i<span className="text-brand-500">SQL</span> <span className={dark ? 'text-teal-400' : 'text-teal-600'}>Lab</span>
        </div>
      </div>
    </div>
  );
}

export function Spinner({ className = '' }: { className?: string }) { return <Loader2 className={clsx('h-4 w-4 animate-spin', className)} />; }

export function PageLoading({ text = 'Đang tải dữ liệu...' }: { text?: string }) {
  return <div className="flex items-center justify-center gap-2 py-16 text-slate-500"><Spinner /> {text}</div>;
}

export function ErrorBox({ error, onRetry }: { error: string; onRetry?: () => void }) {
  return (
    <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
      {error} {onRetry && <button className="ml-2 font-medium underline" onClick={onRetry}>Thử lại</button>}
    </div>
  );
}

export function Empty({ text, icon }: { text: string; icon?: ReactNode }) {
  return <div className="flex flex-col items-center gap-2 py-12 text-sm text-slate-400">{icon ?? <Inbox className="h-8 w-8" />}{text}</div>;
}

export function Modal({ open, onClose, title, children, footer, width = 'max-w-lg', closable = true, tone }: {
  open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; footer?: ReactNode; width?: string; closable?: boolean; tone?: 'warning' | 'danger';
}) {
  useEffect(() => {
    if (!open || !closable) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, closable, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-start sm:p-4 sm:pt-[6vh]" onMouseDown={(e) => { if (closable && e.target === e.currentTarget) onClose(); }}>
      {/* Điện thoại: dạng ngăn kéo từ dưới lên; nội dung cuộn bên trong, nút thao tác luôn hiện ở đáy. */}
      <div className={clsx('flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:max-h-[88vh] sm:rounded-xl', width, tone === 'warning' && 'ring-4 ring-amber-300', tone === 'danger' && 'ring-4 ring-rose-400')}>
        {title !== undefined && (
          <div className={clsx('flex shrink-0 items-center justify-between rounded-t-2xl border-b px-4 py-3 sm:rounded-t-xl sm:px-5', tone === 'warning' && 'bg-amber-50', tone === 'danger' && 'bg-rose-50')}>
            <div className="min-w-0 text-base font-semibold text-slate-900">{title}</div>
            {closable && <button className="-mr-1 rounded p-1.5 text-slate-400 hover:bg-slate-100" onClick={onClose} aria-label="Đóng"><X className="h-5 w-5" /></button>}
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">{children}</div>
        {footer && <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t bg-slate-50 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:rounded-b-xl sm:px-5 [&>*]:flex-1 sm:[&>*]:flex-none">{footer}</div>}
      </div>
    </div>
  );
}

export function Stat({ label, value, icon, tone = 'brand', hint }: { label: string; value: ReactNode; icon?: ReactNode; tone?: 'brand' | 'teal' | 'amber' | 'rose' | 'slate' | 'emerald'; hint?: ReactNode }) {
  const tones: Record<string, string> = { brand: 'bg-brand-50 text-brand-600', teal: 'bg-teal-50 text-teal-600', amber: 'bg-amber-50 text-amber-600', rose: 'bg-rose-50 text-rose-600', slate: 'bg-slate-100 text-slate-600', emerald: 'bg-emerald-50 text-emerald-600' };
  return (
    <div className="card flex items-center gap-4 p-3 sm:p-4">
      {icon && <div className={clsx('hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl sm:flex', tones[tone])}>{icon}</div>}
      <div className="min-w-0">
        <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
        <div className="text-2xl font-bold text-slate-900">{value}</div>
        {hint && <div className="text-xs text-slate-500">{hint}</div>}
      </div>
    </div>
  );
}

export function Badge({ children, tone = 'slate' }: { children: ReactNode; tone?: 'slate' | 'brand' | 'teal' | 'amber' | 'rose' | 'emerald' | 'violet' }) {
  const t: Record<string, string> = { slate: 'bg-slate-100 text-slate-700', brand: 'bg-brand-100 text-brand-700', teal: 'bg-teal-100 text-teal-700', amber: 'bg-amber-100 text-amber-800', rose: 'bg-rose-100 text-rose-700', emerald: 'bg-emerald-100 text-emerald-700', violet: 'bg-violet-100 text-violet-700' };
  return <span className={clsx('badge', t[tone])}>{children}</span>;
}

export function PageHeader({ title, desc, actions, icon }: { title: ReactNode; desc?: ReactNode; actions?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        {icon && <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-teal-500 text-white shadow">{icon}</div>}
        <div>
          <h1 className="text-xl font-bold">{title}</h1>
          {desc && <p className="mt-0.5 text-sm text-slate-500">{desc}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Field({ label, children, hint, className }: { label: ReactNode; children: ReactNode; hint?: ReactNode; className?: string }) {
  return <label className={clsx('block', className)}><span className="label">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}</label>;
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { id: T; label: ReactNode }[] }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
      {items.map((i) => (
        <button key={i.id} onClick={() => onChange(i.id)} className={clsx('rounded-md px-3 py-1.5 text-sm font-medium transition', value === i.id ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900')}>{i.label}</button>
      ))}
    </div>
  );
}

export function Progress({ value, tone = 'brand' }: { value: number; tone?: 'brand' | 'teal' | 'emerald' }) {
  const c = tone === 'teal' ? 'bg-teal-500' : tone === 'emerald' ? 'bg-emerald-500' : 'bg-brand-500';
  return <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100"><div className={clsx('h-full rounded-full transition-all', c)} style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }} /></div>;
}

export function confirmAsk(text: string) { return window.confirm(text); }

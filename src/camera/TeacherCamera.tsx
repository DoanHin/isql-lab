import clsx from 'clsx';
import { BellRing, Camera, CameraOff } from 'lucide-react';
import { fmtDate } from '../api';
import { CAM_LABEL } from './StudentCamera';

export interface CamAlert { id: number; kind: string; detail?: string | null; confidence?: number | null; started_at: string; ended_at?: string | null; full_name: string; class_name?: string | null; seq_no?: number | null; title?: string; seen_at?: string | null }
export interface CamStudent { user_id: string; full_name: string; seq_no: number | null; class_name: string | null; override: boolean | null; attempt_status: string | null; state: string | null; phone_count: number }

/** Mới nghi (độ chắc chắn thấp). Khi chắc hơn, chính cảnh báo này đổi thành "Phát hiện điện thoại". */
export const isSuspect = (a: CamAlert) => a.kind === 'phone' && a.detail === 'suspect';
/** Cúi mặt lâu: chỉ nhắc để giáo viên nhìn lại, không kêu chuông, không tính vào số lần. */
export const isHead = (a: CamAlert) => a.kind === 'phone' && a.detail === 'headdown';
export const alertText = (a: CamAlert) => isHead(a) ? 'Cúi mặt hoặc quay đi quá 5 giây' : a.kind === 'phone' ? (isSuspect(a) ? 'Nghi có điện thoại, hãy nhìn lại' : 'Phát hiện điện thoại') : a.kind === 'covered' ? 'Camera bị che hoặc tối đen' : `Chưa bật được camera (${(CAM_LABEL[a.detail || ''] || 'lỗi').toLowerCase()})`;
const who = (a: CamAlert) => `${a.full_name}${a.class_name ? ` · ${a.class_name}` : ''}${a.seq_no != null ? ` · STT ${a.seq_no}` : ''}`;
const time = (d: string) => new Date(d).toLocaleTimeString('vi-VN', { hour12: false });

/** Dải cảnh báo luôn nằm trên cùng, ở mọi trang quản trị. */
export function AlertBanner({ alerts, onSeen }: { alerts: CamAlert[]; onSeen: (ids: number[]) => void }) {
  if (!alerts.length) return null;
  return (
    <div role="alert" className="sticky top-0 z-30 border-b-2 border-rose-400 bg-rose-50 px-4 py-2 shadow-lg">
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-bold text-rose-700"><BellRing className="h-5 w-5" /> {alerts.length} cảnh báo camera chưa xem</div>
        <button className="btn-outline btn-sm" onClick={() => onSeen(alerts.map((a) => a.id))}>Đã xem tất cả</button>
      </div>
      <ul className="max-h-44 divide-y divide-rose-100 overflow-y-auto">
        {alerts.map((a) => (
          <li key={a.id} className="flex items-center justify-between gap-2 py-1 text-sm">
            <span><span className="font-mono text-slate-500">{time(a.started_at)}</span> · <b>{who(a)}</b> · <span className={clsx('font-semibold', a.kind === 'phone' && !a.detail ? 'text-rose-700' : 'text-amber-700')}>{alertText(a)}</span></span>
            <button className="btn-ghost btn-sm shrink-0" onClick={() => onSeen([a.id])}>Đã xem</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} className={clsx('relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50', on ? 'bg-emerald-500' : 'bg-slate-300')}>
      <span className={clsx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', on ? 'left-[22px]' : 'left-0.5')} />
    </button>
  );
}

function stateOf(s: CamStudent, on: boolean) {
  if (s.attempt_status === 'submitted' || s.attempt_status === 'locked') return { t: 'Đã nộp bài', c: 'text-slate-400' };
  if (s.state === 'mobile' && s.attempt_status) return { t: 'Thi bằng điện thoại, không dùng camera', c: 'text-violet-700' };
  if (!on) return { t: 'Không yêu cầu', c: 'text-slate-400' };
  if (!s.attempt_status) return { t: 'Chưa vào thi', c: 'text-slate-400' };
  if (s.state === 'on') return { t: 'Đang bật', c: 'text-emerald-700' };
  return { t: CAM_LABEL[s.state || 'idle'] || 'Chưa bật', c: s.state === 'loading' || s.state === 'asking' ? 'text-amber-700' : 'text-rose-700 font-semibold' };
}

export function CameraControls({ required, students, events, busy, onAll, onStudent }: {
  required: boolean; students: CamStudent[]; events: CamAlert[]; busy?: boolean; onAll: (v: boolean) => void; onStudent: (id: string, v: boolean) => void;
}) {
  return (
    <div className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 font-semibold"><Camera className="h-4 w-4" /> Camera phát hiện điện thoại</div>
          <div className="text-sm text-slate-500">Bấm được cả khi học sinh đang thi, máy học sinh nhận lệnh trong khoảng 10 giây. Cảnh báo không tự trừ điểm.</div>
        </div>
        <div className="flex gap-2">
          <button className={clsx('btn', required ? 'btn-teal' : 'btn-outline')} aria-pressed={required} disabled={busy} onClick={() => onAll(true)}><Camera className="h-4 w-4" /> {required ? 'Đang yêu cầu cả đề' : 'Yêu cầu bật cả đề'}</button>
          <button className="btn btn-outline" disabled={busy} onClick={() => onAll(false)}><CameraOff className="h-4 w-4" /> Tắt tất cả</button>
        </div>
      </div>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1 text-sm font-medium">Từng học sinh <span className="font-normal text-slate-500">(tắt cho bạn nào máy không đảm bảo)</span></div>
          <ul className="max-h-72 divide-y overflow-y-auto rounded-lg border">
            {students.map((s) => { const on = s.override ?? required; const st = stateOf(s, on); return (
              <li key={s.user_id} className="flex items-center gap-3 px-3 py-1.5 text-sm">
                <Switch on={on} disabled={busy} label={`Camera của ${s.full_name}`} onChange={(v) => onStudent(s.user_id, v)} />
                <span className="min-w-0 flex-1"><span className="block">{s.class_name && <span className="text-slate-500">{s.class_name} · {s.seq_no}. </span>}<b className="font-medium">{s.full_name}</b></span><span className={clsx('block text-xs', st.c)}>{st.t}</span></span>
                {s.phone_count > 0 && <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">Điện thoại: {s.phone_count} lần</span>}
              </li>); })}
            {!students.length && <li className="px-3 py-3 text-sm text-slate-400">Chưa có học sinh.</li>}
          </ul>
        </div>
        <div>
          <div className="mb-1 text-sm font-medium">Nhật ký camera</div>
          <ul className="max-h-72 divide-y overflow-y-auto rounded-lg border text-sm">
            {events.map((e) => <li key={e.id} className="px-3 py-1.5">{fmtDate(e.started_at)} · <b>{who(e)}</b> · <span className={e.kind === 'phone' && !e.detail ? 'text-rose-700' : 'text-amber-700'}>{alertText(e)}</span>{e.ended_at && ` · ${Math.max(1, Math.round((+new Date(e.ended_at) - +new Date(e.started_at)) / 1000))} giây`}</li>)}
            {!events.length && <li className="px-3 py-3 text-slate-400">Chưa có cảnh báo nào.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}

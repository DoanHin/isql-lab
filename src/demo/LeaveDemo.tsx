import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { ShieldAlert } from 'lucide-react';
import PenaltySteps from '../components/PenaltySteps';
import { createLeaveWatcher } from '../lib/leaveWatch';
import { DEFAULT_STEPS, pct } from '../lib/penalty';
import { initAudio, startAlarm, stopAlarm, uid } from '../lib/alarm';
import { ProctorRules } from '../student/Exams';

const QS = [
  { q: 'Câu 1. Câu lệnh nào lấy tên các học sinh có điểm từ 8 trở lên, sắp xếp điểm giảm dần?', o: ['SELECT ten FROM hs WHERE diem >= 8 ORDER BY diem DESC', 'SELECT ten FROM hs ORDER BY diem >= 8', 'SELECT ten WHERE diem >= 8 FROM hs', 'SELECT diem FROM hs WHERE ten >= 8'] },
  { q: 'Câu 2. Trường nào nên làm khóa chính của bảng Học sinh?', o: ['Mã học sinh', 'Họ tên', 'Ngày sinh', 'Lớp'] },
];

/** Dùng đúng bộ nhận biết rời trang của phòng thi thật (createLeaveWatcher). */
export default function LeaveDemo() {
  const [steps, setSteps] = useState<number[]>(DEFAULT_STEPS);
  const [log, setLog] = useState<{ id: string; at: number; back?: number }[]>([]);
  const [warn, setWarn] = useState(false);
  const [pick, setPick] = useState<Record<number, string>>({});
  const n = log.length, max = steps.length, locked = n >= max;
  const lockedRef = useRef(locked); lockedRef.current = locked;

  useEffect(() => {
    const w = createLeaveWatcher({
      touch: window.matchMedia('(pointer: coarse)').matches, newId: uid, isFocused: () => document.hasFocus(),
      onLeave: (e) => { startAlarm(); setLog((l) => [...l, { id: e.id, at: e.at }]); },
      onReturn: (e, at) => { setLog((l) => l.map((x) => (x.id === e.id ? { ...x, back: at } : x))); setWarn(true); },
    });
    const onVis = () => { if (document.visibilityState === 'visible') w.visible(); else if (!lockedRef.current) w.hidden(); };
    const onBlur = () => { if (document.visibilityState === 'visible' && !lockedRef.current) w.blurred(); };
    const onFocus = () => { if (document.visibilityState === 'visible') w.focused(); };
    const onTouch = (e: TouchEvent) => { if (e.touches.length > 1) w.pinch(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    window.addEventListener('touchstart', onTouch, { passive: true, capture: true });
    window.addEventListener('touchmove', onTouch, { passive: true, capture: true });
    window.addEventListener('pointerdown', initAudio);
    return () => {
      w.stop(); stopAlarm();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('touchstart', onTouch, { capture: true });
      window.removeEventListener('touchmove', onTouch, { capture: true });
      window.removeEventListener('pointerdown', initAudio);
    };
  }, []);

  const rate = n ? steps[Math.min(n, max) - 1] : 0;
  return (
    <div className="grid gap-4 p-4 lg:grid-cols-2">
      <section className="min-w-0 space-y-3">
        <div className="flex items-center justify-between"><h1 className="text-lg font-bold">Màn hình học sinh</h1>
          <span className={clsx('flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', n ? 'bg-rose-100 text-rose-700' : 'bg-slate-200 text-slate-700')}><ShieldAlert className="h-4 w-4" /> Vi phạm: {Math.min(n, max)}/{max}</span></div>
        <p className="text-sm text-slate-600">Hãy phóng to, thu nhỏ màn hình bằng hai ngón: số vi phạm phải giữ nguyên. Sau đó chuyển sang ứng dụng khác vài giây rồi quay lại: số vi phạm phải tăng. Trên máy tính, mở cửa sổ khác từ 3 giây cũng bị tính.</p>
        {warn && n > 0 && <div role="alert" className="rounded-lg border-2 border-rose-400 bg-rose-50 p-3 text-sm text-rose-800">
          <b>{locked ? `Rời trang lần ${n}: bài thi tự nộp và bị khóa.` : `Bạn đã rời trang thi lần ${n}.`}</b> Mức trừ hiện tại: {pct(rate)}.
          <button className="btn-outline btn-sm ml-2" onClick={() => { stopAlarm(); setWarn(false); }}>Tôi đã hiểu</button></div>}
        {QS.map((x, i) => <div key={i} className={clsx('card p-4', locked && 'pointer-events-none opacity-50')}><div className="font-medium">{x.q}</div>
          <div className="mt-3 space-y-2">{x.o.map((o) => <button key={o} onClick={() => setPick({ ...pick, [i]: o })} className={clsx('block w-full rounded-lg border px-3 py-2 text-left text-sm', pick[i] === o ? 'border-brand-500 bg-brand-50' : 'border-slate-200')}>{o}</button>)}</div></div>)}
      </section>
      <section className="min-w-0 space-y-3">
        <h2 className="text-lg font-bold">Phần giáo viên đặt</h2>
        <div className="card p-3 text-sm"><PenaltySteps steps={steps} locked={false} onChange={setSteps} /></div>
        <div className="card p-4 text-sm"><div className="mb-1 font-semibold">Nhật ký rời trang</div>
          {!n ? <span className="text-slate-500">Chưa có.</span> : <ul>{log.map((l, i) => <li key={l.id}>Lần {i + 1} · {new Date(l.at).toLocaleTimeString('vi-VN', { hour12: false })}{l.back ? ` · quay lại sau ${Math.max(1, Math.round((l.back - l.at) / 1000))} giây` : ''}</li>)}</ul>}
          {n > 0 && <button className="btn-outline btn-sm mt-2" onClick={() => { stopAlarm(); setLog([]); setWarn(false); }}>Làm lại từ đầu</button>}</div>
        <ProctorRules steps={steps} />
      </section>
    </div>
  );
}

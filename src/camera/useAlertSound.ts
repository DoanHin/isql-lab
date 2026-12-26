import { useEffect, useRef } from 'react';
import { initAudio, notify, startAlarm, stopAlarm } from '../lib/alarm';
import { alertText, isHead, isSuspect, type CamAlert } from './TeacherCamera';

/** Có cảnh báo mới → kêu chuông vài giây và hiện thông báo của trình duyệt. */
export function useAlertSound(alerts: CamAlert[]) {
  const rung = useRef(new Set<string>()); const t = useRef<number>();
  useEffect(() => { window.addEventListener('pointerdown', initAudio); return () => { window.removeEventListener('pointerdown', initAudio); clearTimeout(t.current); stopAlarm(); }; }, []);
  useEffect(() => {
    if (!alerts.length) { clearTimeout(t.current); stopAlarm(); return; }
    // Từ "nghi" chuyển thành "phát hiện" cũng kêu lại.
    const fresh = alerts.filter((a) => !isHead(a) && !rung.current.has(`${a.id}:${isSuspect(a)}`));
    if (!fresh.length) return;
    for (const a of fresh) { rung.current.add(`${a.id}:${isSuspect(a)}`); if (!isSuspect(a)) rung.current.add(`${a.id}:true`); }
    const a = fresh.reduce((x, y) => (y.id > x.id ? y : x));
    startAlarm(); clearTimeout(t.current); t.current = window.setTimeout(stopAlarm, 4000);
    notify('iSQL Lab – Cảnh báo camera', `${a.full_name}${a.class_name ? ` (${a.class_name})` : ''}: ${alertText(a)}`);
  }, [alerts]);
}

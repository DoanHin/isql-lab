import { useEffect, useRef } from 'react';
import { initAudio, notify, startAlarm, stopAlarm } from '../lib/alarm';
import { alertText, type CamAlert } from './TeacherCamera';

/** Có cảnh báo mới → kêu chuông vài giây và hiện thông báo của trình duyệt. */
export function useAlertSound(alerts: CamAlert[]) {
  const top = useRef(0); const t = useRef<number>();
  useEffect(() => { window.addEventListener('pointerdown', initAudio); return () => { window.removeEventListener('pointerdown', initAudio); clearTimeout(t.current); stopAlarm(); }; }, []);
  useEffect(() => {
    if (!alerts.length) { clearTimeout(t.current); stopAlarm(); return; }
    const max = Math.max(...alerts.map((a) => a.id));
    if (max <= top.current) return;
    top.current = max;
    const a = alerts.find((x) => x.id === max)!;
    startAlarm(); clearTimeout(t.current); t.current = window.setTimeout(stopAlarm, 4000);
    notify('iSQL Lab – Cảnh báo camera', `${a.full_name}${a.class_name ? ` (${a.class_name})` : ''}: ${alertText(a)}`);
  }, [alerts]);
}

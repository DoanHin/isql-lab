import { useEffect, useState } from 'react';
import { get, post } from '../api';
import { askNotificationPermission } from '../lib/alarm';
import { AlertBanner, type CamAlert } from '../camera/TeacherCamera';
import { useAlertSound } from '../camera/useAlertSound';

/** Hỏi cảnh báo mới 1,5 giây/lần khi có bài thi đang dùng camera, thưa hơn khi không có. */
export default function CameraAlerts() {
  const [alerts, setAlerts] = useState<CamAlert[]>([]);
  useAlertSound(alerts);
  useEffect(() => {
    let stop = false; let t: number | undefined; let asked = false;
    const loop = async () => {
      let next = 15_000;
      try {
        const r = await get('/admin/camera/alerts');
        if (stop) return;
        if (!r.available) next = 120_000;
        else { setAlerts(r.alerts); if (r.active) { next = 1500; if (!asked) { asked = true; askNotificationPermission(); } } }
      } catch { if (stop) return; next = 5000; }
      t = window.setTimeout(loop, next);
    };
    loop();
    return () => { stop = true; clearTimeout(t); };
  }, []);
  const seen = async (ids: number[]) => { setAlerts((a) => a.filter((x) => !ids.includes(x.id))); await post('/admin/camera/alerts/seen', { ids }).catch(() => {}); };
  return <AlertBanner alerts={alerts} onSeen={seen} />;
}

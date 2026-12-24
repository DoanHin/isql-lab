import { useCallback, useEffect, useRef, useState } from 'react';
import { post } from '../api';
import { isFailed, isMobileDevice, isRunning, useCamera, type CamEvent } from './engine';

const POLL = 10_000;
/** Trong phòng thi: hỏi giáo viên có yêu cầu camera không, báo trạng thái và gửi cảnh báo ngay khi có. */
export function useExamCamera(attemptId: string | undefined, active: boolean) {
  const cam = useCamera();
  const [required, setRequired] = useState<boolean | null>(null); // null: chưa hỏi được máy chủ
  const [skipped, setSkipped] = useState(false);
  const mobile = useRef(isMobileDevice()).current;
  const box = useRef<CamEvent[]>([]);
  const off = useRef(false);      // máy chủ chưa có tính năng → thôi không hỏi nữa
  const busy = useRef(false); const again = useRef(false); const retry = useRef<number>();

  const sync = useCallback(async () => {
    if (!attemptId || off.current) return;
    if (busy.current) { again.current = true; return; }
    busy.current = true; clearTimeout(retry.current);
    const events = box.current.slice(0, 20);
    let failed = false;
    try {
      const r = await post(`/attempts/${attemptId}/camera`, { state: mobile ? 'mobile' : cam.state, events });
      box.current = box.current.filter((e) => !events.includes(e));
      if (!r.available) off.current = true;
      setRequired(!!r.required);
    } catch { failed = true; } finally { busy.current = false; }
    // Mất mạng: giữ cảnh báo lại và thử gửi tiếp sau 3 giây.
    if (failed) { if (box.current.length) retry.current = window.setTimeout(sync, 3000); again.current = false; } else if (again.current || box.current.length) { again.current = false; sync(); }
  }, [attemptId, cam, mobile]);

  useEffect(() => {
    if (!active) return;
    cam.attach((e) => { box.current = [...box.current, e].slice(-100); sync(); });
    sync();
    const t = setInterval(sync, POLL);
    return () => { clearInterval(t); clearTimeout(retry.current); cam.attach(null); cam.stop(); };
  }, [active, cam, sync]);

  useEffect(() => { if (active) sync(); }, [active, cam.state, sync]);
  useEffect(() => { if (active && required === false) cam.stop(); }, [active, required, cam]);
  useEffect(() => { if (isRunning(cam.state)) setSkipped(false); }, [cam.state]);

  const need = active && required === true && !mobile;
  return { cam, need, gate: need && !isRunning(cam.state) && !(skipped && isFailed(cam.state)), skip: () => setSkipped(true) };
}

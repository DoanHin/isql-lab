/**
 * Demo camera: camera và bộ nhận diện là thật, còn lớp học là giả.
 * KHÔNG gọi API nào, không cần đăng nhập, không đọc hay ghi CSDL. Đóng trang là hết.
 */
import { useEffect, useRef, useState } from 'react';
import { isFailed, isMobileDevice, isRunning, useCamera, type CamEvent } from '../camera/engine';
import { CameraPill, CameraPreview, CameraRules, CameraSetup } from '../camera/StudentCamera';
import { AlertBanner, CameraControls, type CamAlert, type CamStudent } from '../camera/TeacherCamera';
import { useAlertSound } from '../camera/useAlertSound';

const ME = 'me';
const FAKE: CamStudent[] = [
  { user_id: ME, full_name: 'Máy này (bạn đang thử)', class_name: '11A1', seq_no: 1, override: null, attempt_status: 'in_progress', state: 'idle', phone_count: 0 },
  { user_id: 'b', full_name: 'Học sinh mẫu B', class_name: '11A1', seq_no: 2, override: null, attempt_status: 'in_progress', state: 'on', phone_count: 0 },
  { user_id: 'c', full_name: 'Học sinh mẫu C (thi bằng điện thoại)', class_name: '11A1', seq_no: 3, override: null, attempt_status: 'in_progress', state: 'mobile', phone_count: 0 },
];

export default function CameraDemo() {
  const cam = useCamera();
  const mobile = isMobileDevice();
  const [required, setRequired] = useState(false);
  const [over, setOver] = useState<Record<string, boolean>>({});
  const [events, setEvents] = useState<CamAlert[]>([]);
  const [seen, setSeen] = useState<number[]>([]);
  const [skipped, setSkipped] = useState(false);
  const [choice, setChoice] = useState<string | null>(null);
  const ids = useRef(new Map<string, number>());

  useEffect(() => {
    cam.attach((e: CamEvent) => {
      if (e.ended) { const n = ids.current.get(e.id); setEvents((x) => x.map((v) => (v.id === n ? { ...v, ended_at: new Date(e.at).toISOString() } : v))); return; }
      const old = ids.current.get(e.id);
      if (old) { setSeen((s) => s.filter((v) => v !== old)); setEvents((x) => x.map((v) => (v.id === old ? { ...v, detail: e.detail, confidence: e.confidence } : v))); return; }
      const n = ids.current.size + 1; ids.current.set(e.id, n);
      setEvents((x) => [{ id: n, kind: e.kind, detail: e.detail, confidence: e.confidence, started_at: new Date(e.at).toISOString(), full_name: FAKE[0].full_name, class_name: '11A1', seq_no: 1 }, ...x]);
    });
    return () => { cam.attach(null); cam.stop(); };
  }, [cam]);

  const need = over[ME] ?? required;
  useEffect(() => { if (!need) cam.stop(); setSkipped(false); }, [need, cam]);
  const alerts = events.filter((e) => !seen.includes(e.id));
  useAlertSound(alerts);
  const run = isRunning(cam.state);
  const gate = need && !run && !(skipped && isFailed(cam.state));
  const phones = events.filter((e) => e.kind === 'phone' && !e.detail).length;
  const students = FAKE.map((s) => ({ ...s, override: over[s.user_id] ?? null, ...(s.user_id === ME ? { state: cam.state, phone_count: phones } : {}) }));

  return (
    <div>
      {mobile && <div className="bg-amber-50 px-4 py-2 text-sm text-amber-900">Bạn đang mở bằng điện thoại. Trong bài thi thật, học sinh dùng điện thoại không bị yêu cầu camera. Hãy mở trang này trên máy tính để thử.</div>}
      <div className="grid gap-4 p-4 xl:grid-cols-2">
        <section className="min-w-0 space-y-3">
          <h1 className="text-lg font-bold">1. Màn hình giáo viên</h1>
          <AlertBanner alerts={alerts} onSeen={(x) => setSeen((s) => [...s, ...x])} />
          <CameraControls required={required} students={students} events={events}
            onAll={(v) => { setRequired(v); setOver((o) => Object.fromEntries(Object.entries(o).filter(([, on]) => !on))); }}
            onStudent={(id, v) => setOver((o) => ({ ...o, [id]: v }))} />
        </section>
        <section className="min-w-0 space-y-3">
          <h2 className="text-lg font-bold">2. Màn hình học sinh</h2>
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b px-4 py-2"><b className="text-sm">Bài kiểm tra mẫu</b>{need && <CameraPill cam={cam} />}</div>
            {gate ? <div className="space-y-3 p-4">
              <div className="font-semibold">Giáo viên yêu cầu bật camera</div><CameraRules /><CameraSetup cam={cam} />
              {isFailed(cam.state) && <button className="btn-outline w-full" onClick={() => setSkipped(true)}>Làm bài tiếp, tôi sẽ báo giáo viên</button>}
            </div> : <div className="p-4">
              <div className="font-medium">Câu 1. Trường dùng để phân biệt các bản ghi trong một bảng gọi là gì?</div>
              <div className="mt-3 space-y-2">{['Khóa chính', 'Khóa ngoài', 'Truy vấn', 'Biểu mẫu'].map((o) => <button key={o} onClick={() => setChoice(o)} className={`block w-full rounded-lg border px-4 py-2 text-left text-sm ${choice === o ? 'border-brand-500 bg-brand-50' : 'border-slate-200'}`}>{o}</button>)}</div>
              {!need && <p className="mt-3 text-sm text-slate-500">Hãy bấm “Yêu cầu bật cả đề” ở màn hình giáo viên để bắt đầu thử.</p>}
            </div>}
          </div>
          {run && <div className="card p-4">
            <div className="mb-2 font-semibold">Máy đang thấy gì <span className="font-normal text-slate-500">(khung này chỉ có ở bản demo)</span></div>
            <CameraPreview cam={cam} showBox className="mx-auto max-w-md" />
            <div className="mt-2 text-sm">{cam.state === 'loading' ? 'Đang tải bộ nhận diện, lần đầu có thể mất vài chục giây...' : cam.state === 'nodetect' ? 'Máy này không chạy được bộ nhận diện.' : cam.phoneLevel === 'sure' ? <b className="text-rose-700">Có điện thoại</b> : cam.phoneLevel === 'suspect' ? <b className="text-amber-700">Nghi có điện thoại</b> : 'Không thấy điện thoại'}
              {(cam.state === 'on' || cam.state === 'covered') && <span className="text-slate-500"> · độ chắc chắn {Math.round(cam.score * 100)}% · độ sáng {Math.round(cam.luma)} · xử lý {Math.round(cam.ms)} ms mỗi hình · {cam.strong ? 'bộ nhận diện chính' : 'đang tải bộ nhận diện chính'}</span>}</div>
            {cam.faceOn && <div className="mt-1 text-sm">{cam.headDown ? <b className="text-amber-700">Đang cúi mặt hoặc quay đi lâu</b> : 'Hướng mặt'}<span className="text-slate-500"> · {!cam.headReady ? 'đang học tư thế ngồi bình thường, hãy nhìn màn hình khoảng 10 giây' : cam.headAngle === null ? 'không thấy mặt' : `cúi thêm ${Math.max(0, Math.round(cam.headAngle))}° so với bình thường`} · xử lý {Math.round(cam.faceMs)} ms</span></div>}
          </div>}
        </section>
      </div>
    </div>
  );
}

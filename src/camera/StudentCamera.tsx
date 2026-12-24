import { useEffect, useRef } from 'react';
import clsx from 'clsx';
import { Camera, CameraOff } from 'lucide-react';
import { Modal, Spinner } from '../ui/kit';
import { isFailed, isRunning, type useCamera } from './engine';

type Cam = ReturnType<typeof useCamera>;

export const CAM_LABEL: Record<string, string> = {
  idle: 'Chưa bật', asking: 'Đang chờ cho phép', loading: 'Đang khởi động', on: 'Đang bật', covered: 'Đang bị che', nodetect: 'Bật, không nhận diện được',
  denied: 'Bị từ chối quyền', missing: 'Không có camera', lost: 'Camera bị ngắt', mobile: 'Thi bằng điện thoại',
};
const FAIL_TEXT: Record<string, string> = {
  denied: 'Trình duyệt đang chặn camera. Bấm vào biểu tượng ổ khóa hoặc camera ở đầu thanh địa chỉ, chọn Cho phép, rồi bấm Thử lại.',
  missing: 'Không tìm thấy camera, hoặc camera đang được ứng dụng khác sử dụng (Zoom, Meet...). Hãy cắm lại hoặc đóng ứng dụng đó, rồi bấm Thử lại.',
  lost: 'Camera vừa bị ngắt. Hãy kiểm tra dây cắm rồi bấm Thử lại.',
};

/** Hình xem trước, chỉ hiển thị trên máy của học sinh. */
export function CameraPreview({ cam, showBox = false, className }: { cam: Cam; showBox?: boolean; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (ref.current && ref.current.srcObject !== cam.stream) { ref.current.srcObject = cam.stream; ref.current.play().catch(() => {}); } }, [cam.stream]);
  const b = showBox ? cam.box : null;
  return (
    <div className={clsx('relative overflow-hidden rounded-lg bg-slate-900', className)} style={{ transform: 'scaleX(-1)' }}>
      <video ref={ref} muted playsInline autoPlay className="block w-full" />
      {b && <div className={clsx('absolute rounded border-4', cam.phoneActive ? 'border-rose-500' : 'border-amber-400')} style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }} />}
    </div>
  );
}

export function CameraRules() {
  return (
    <div className="rounded-lg border border-sky-300 bg-sky-50 p-4 text-sm text-sky-900">
      <div className="mb-2 flex items-center gap-2 font-semibold"><Camera className="h-4 w-4" /> Bài thi này yêu cầu bật camera</div>
      <ul className="list-disc space-y-1 pl-5">
        <li>Ngồi sao cho camera thấy rõ khuôn mặt và hai tay. Giữ camera bật và không che trong suốt giờ thi.</li>
        <li>Khi camera thấy điện thoại, hệ thống <b>báo ngay cho giáo viên</b>.</li>
        <li>Hình ảnh chỉ được phân tích ngay trên máy của bạn. Hệ thống <b>không ghi, không lưu và không gửi hình</b> đi đâu.</li>
      </ul>
    </div>
  );
}

export function CameraSetup({ cam }: { cam: Cam }) {
  const run = isRunning(cam.state);
  return (
    <div className="space-y-2 text-sm">
      {run ? <>
        <CameraPreview cam={cam} className="mx-auto max-w-[260px]" />
        <div className="text-center font-medium text-emerald-700">Camera đã bật. Bạn có thể vào làm bài.</div>
      </> : isFailed(cam.state) ? <>
        <div className="rounded-lg bg-rose-50 p-3 text-rose-800"><b>Chưa bật được camera.</b> {FAIL_TEXT[cam.state]}</div>
        <button type="button" className="btn-primary w-full" onClick={() => cam.start()}><Camera className="h-4 w-4" /> Thử lại</button>
        <div className="text-slate-600">Vẫn không được? Bạn cứ vào làm bài và báo giáo viên trong phòng. Giáo viên sẽ thấy máy của bạn chưa bật camera.</div>
      </> : <>
        <button type="button" className="btn-primary w-full" disabled={cam.state === 'asking'} onClick={() => cam.start()}>{cam.state === 'asking' ? <Spinner /> : <Camera className="h-4 w-4" />} Bật camera</button>
        {cam.state === 'asking' && <div className="text-center text-slate-600">Trình duyệt đang hỏi quyền dùng camera. Hãy chọn <b>Cho phép</b>.</div>}
      </>}
    </div>
  );
}

/** Chắn phòng thi cho tới khi bật camera. Bật không được thì vẫn cho làm tiếp, giáo viên đã được báo. */
export function CameraGate({ cam, onSkip }: { cam: Cam; onSkip: () => void }) {
  return (
    <Modal open onClose={() => {}} closable={false} title="Giáo viên yêu cầu bật camera"
      footer={isFailed(cam.state) ? <button className="btn-outline" onClick={onSkip}>Làm bài tiếp, tôi sẽ báo giáo viên</button> : undefined}>
      <div className="space-y-3"><CameraRules /><CameraSetup cam={cam} /></div>
    </Modal>
  );
}

export function CameraPill({ cam }: { cam: Cam }) {
  const bad = isFailed(cam.state) || cam.state === 'covered' || cam.state === 'idle';
  const text = cam.state === 'covered' ? 'Camera đang bị che' : cam.state === 'asking' ? 'Đang chờ camera' : bad ? 'Bật lại camera' : 'Camera bật';
  return (
    <button type="button" title={CAM_LABEL[cam.state]} disabled={!isFailed(cam.state)} onClick={() => cam.start()}
      className={clsx('flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', bad ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-800')}>
      {bad ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}<span className="hidden sm:inline">{text}</span>
    </button>
  );
}

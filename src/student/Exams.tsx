import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ClipboardCheck, Clock, KeyRound, ShieldAlert, Play, RotateCw, Eye, CalendarClock } from 'lucide-react';
import { post, fmtDate, fmtNum } from '../api';
import { useApi } from '../ui/useApi';
import { Badge, Empty, ErrorBox, Field, Modal, PageLoading, Spinner } from '../ui/kit';
import { StudentHeader } from './StudentLayout';
import { useToast } from '../ui/toast';
import { get } from '../api';
import { camera, isFailed, isMobileDevice, isRunning, useCamera } from '../camera/engine';
import { CameraRules, CameraSetup } from '../camera/StudentCamera';
import { askNotificationPermission, initAudio } from '../lib/alarm';

const PHASE_TONE: Record<string, any> = { scheduled: 'amber', ongoing: 'emerald', ended: 'slate', published: 'violet' };
const SUBMIT_LABEL: Record<string, string> = { manual: 'Tự nộp', timeout: 'Hết giờ', violation: 'Khóa do vi phạm', teacher: 'Giáo viên thu bài' };
import { DEFAULT_STEPS, pct, stepsOf } from '../lib/penalty';

export function ProctorRules({ steps = DEFAULT_STEPS, camera: withCamera = false }: { steps?: number[]; camera?: boolean }) {
  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
      <div className="mb-2 flex items-center gap-2 font-semibold"><ShieldAlert className="h-4 w-4" /> Quy chế giám sát phòng thi</div>
      <ul className="list-disc space-y-1 pl-5">
        <li>Hệ thống ghi nhận khi bạn rời khỏi trang thi (chuyển tab, thu nhỏ trình duyệt, chuyển sang ứng dụng khác). Trên máy tính, chuyển sang cửa sổ khác từ 3 giây cũng bị tính, kể cả khi trang thi vẫn hiện trên màn hình. Mỗi lần rời trang liên tục được tính là <b>một lần vi phạm</b>.</li>
        <li>Phóng to, thu nhỏ trang bằng hai ngón tay hoặc mở bàn phím <b>không</b> bị tính là rời trang.</li>
        {steps.map((r, i) => i === steps.length - 1
          ? <li key={i}><b>Lần {i + 1}:</b> bài thi tự động nộp và bị khóa, không thể vào lại; phần đã làm vẫn được chấm{r > 0 ? ` và trừ ${pct(r)}` : ', không trừ điểm'}.</li>
          : <li key={i}><b>Lần {i + 1}:</b> {r > 0 ? `trừ ${pct(r)} tổng số điểm bài thi.` : 'cảnh báo, chưa trừ điểm.'}</li>)}
        <li>Mức trừ không cộng dồn: Điểm cuối cùng = Điểm bài làm × (1 − tỷ lệ trừ).</li>
        <li>Tải lại trang hoặc mất mạng ngắn <b>không</b> tự động bị coi là vi phạm. Bài làm được lưu tự động trên máy chủ.</li>
      </ul>
      <div className="mt-2 text-xs">{withCamera ? 'Hệ thống không dùng microphone và không ghi màn hình.' : 'Hệ thống không sử dụng webcam, microphone hay ghi màn hình.'} Đây chỉ là công cụ hỗ trợ giám sát; giáo viên là người xem xét và quyết định cuối cùng.</div>
    </div>
  );
}

export default function Exams() {
  const nav = useNavigate();
  const toast = useToast();
  const { data, error, loading, reload } = useApi<any[]>('/exams/available');
  const [starting, setStarting] = useState<any>(null);
  const [code, setCode] = useState('');
  const [accept, setAccept] = useState(false);
  const [busy, setBusy] = useState(false);

  // Camera: chỉ hỏi khi giáo viên yêu cầu. Không hỏi được máy chủ thì vẫn cho vào thi như bình thường.
  const cam = useCamera();
  const [needCam, setNeedCam] = useState(false);
  const camOk = !needCam || isRunning(cam.state) || isFailed(cam.state);
  const open = (e: any) => {
    setStarting(e); setCode(''); setAccept(false); setNeedCam(false);
    if (!isMobileDevice()) get(`/exams/${e.id}/camera`).then((r) => setNeedCam(!!r.required), () => {});
  };
  const close = () => { camera.stop(); setStarting(null); };

  const begin = async () => {
    initAudio();
    if (starting.proctoring_enabled) await askNotificationPermission();
    setBusy(true);
    try {
      const r = await post(`/exams/${starting.id}/start`, { accessCode: code, acceptRules: accept });
      nav(`/exam/${r.attemptId}`);
    } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(false); }
  };

  return (
    <div>
      <StudentHeader icon={<ClipboardCheck />} tone="violet" title="Bài kiểm tra" desc="Các bài kiểm tra giáo viên đã giao cho lớp của bạn." actions={<button className="btn-outline rounded-full" onClick={reload}><RotateCw className="h-4 w-4" /> Làm mới</button>} />
      {loading ? <PageLoading /> : error ? <ErrorBox error={error} onRetry={reload} /> : !data!.length ? <Empty text="Hiện chưa có bài kiểm tra nào được giao cho lớp của bạn." icon={<ClipboardCheck className="h-8 w-8" />} /> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data!.map((e) => (
            <div key={e.id} className={`relative flex flex-col overflow-hidden rounded-2xl border bg-white p-5 pl-6 shadow-sm ${e.active_attempt_id || (e.phase === 'ongoing' && e.remaining > 0) ? 'border-emerald-300 ring-2 ring-emerald-100' : 'border-slate-200'}`}>
              <div className={`absolute inset-y-0 left-0 w-1.5 ${e.phase === 'ongoing' ? 'bg-emerald-500' : e.phase === 'scheduled' ? 'bg-amber-400' : e.phase === 'published' ? 'bg-violet-500' : 'bg-slate-300'}`} />
              <div className="flex items-start justify-between gap-3">
                <div><div className="text-lg font-bold text-slate-900">{e.title}</div><div className="text-xs font-medium uppercase tracking-wide text-slate-400">{e.kind_label}</div></div>
                <Badge tone={PHASE_TONE[e.phase]}>{e.phase_label}</Badge>
              </div>
              {e.description && <p className="mt-2 text-sm text-slate-600">{e.description}</p>}
              <div className="mt-4 grid grid-cols-1 gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-600 sm:grid-cols-2">
                <div className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-slate-400" /> {e.duration_minutes} phút · {fmtNum(e.total_points)} điểm</div>
                <div className="flex items-center gap-1.5"><RotateCw className="h-4 w-4 text-slate-400" /> Còn {e.remaining} lượt làm</div>
                <div className="flex items-center gap-1.5"><CalendarClock className="h-4 w-4 text-slate-400" /> Mở: {fmtDate(e.open_at)}</div>
                <div className="flex items-center gap-1.5"><CalendarClock className="h-4 w-4 text-slate-400" /> Đóng: {fmtDate(e.close_at)}</div>
                {e.need_code && <div className="flex items-center gap-1.5"><KeyRound className="h-4 w-4 text-slate-400" /> Cần mã truy cập</div>}
                {e.proctoring_enabled && <div className="flex items-center gap-1.5 text-amber-700"><ShieldAlert className="h-4 w-4" /> Có giám sát rời trang</div>}
              </div>
              {e.attempts.length > 0 && (
                <div className="mt-3 divide-y rounded-xl border border-slate-100 px-3 text-sm">
                  {e.attempts.map((a: any) => (
                    <div key={a.id} className="flex items-center justify-between py-1">
                      <span>Lượt {a.attempt_no} · Mã đề {a.variant_code} · {a.status === 'in_progress' ? 'Đang làm' : SUBMIT_LABEL[a.submit_type] || 'Đã nộp'}{a.violation_count ? ` · ${a.violation_count} vi phạm` : ''}</span>
                      <span className="flex items-center gap-2">
                        {a.final_score !== null && a.final_score !== undefined && <b className="text-brand-700">{fmtNum(a.final_score)} điểm</b>}
                        {a.status !== 'in_progress' && (e.results_published || e.show_score_after_submit) && <Link className="text-brand-600 hover:underline" to={`/app/exams/review/${a.id}`}><Eye className="inline h-4 w-4" /> Xem</Link>}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-4 flex justify-end">
                {e.active_attempt_id ? <button className="btn-teal rounded-full px-5 py-2.5" onClick={() => { initAudio(); nav(`/exam/${e.active_attempt_id}`); }}><Play className="h-4 w-4" /> Tiếp tục làm bài</button>
                  : e.phase === 'ongoing' && e.remaining > 0 ? <button className="btn-primary rounded-full px-5 py-2.5" onClick={() => open(e)}><Play className="h-4 w-4" /> Bắt đầu làm bài</button>
                  : <button className="btn-outline rounded-full" disabled>{e.phase === 'scheduled' ? 'Chưa đến giờ làm bài' : e.remaining <= 0 ? 'Đã hết lượt làm bài' : 'Đã đóng'}</button>}
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal open={!!starting} onClose={close} title={starting?.title} width="max-w-xl"
        footer={<><button className="btn-outline" onClick={close}>Hủy</button><button className="btn-primary" disabled={busy || !camOk || (starting?.proctoring_enabled && !accept) || (starting?.need_code && !code.trim())} onClick={begin}>{busy && <Spinner />} Vào phòng thi</button></>}>
        {starting && (
          <div className="space-y-4 text-sm">
            <div className="rounded-lg bg-brand-50 p-3 text-brand-900">Thời gian làm bài <b>{starting.duration_minutes} phút</b>, tính từ lúc bấm "Vào phòng thi" (không vượt quá giờ đóng đề). Đề được tạo riêng cho bạn và không thay đổi khi tải lại trang.</div>
            {starting.need_code && <Field label="Mã truy cập"><input className="input" autoFocus value={code} onChange={(e) => setCode(e.target.value)} placeholder="Nhập mã giáo viên cung cấp" /></Field>}
            {starting.proctoring_enabled && <>
              <ProctorRules camera={needCam} steps={stepsOf(starting)} />
              <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={accept} onChange={(e) => setAccept(e.target.checked)} /> <span>Tôi đã đọc và đồng ý tuân thủ quy chế giám sát. Tôi cho phép trình duyệt phát âm thanh và hiển thị thông báo cảnh báo.</span></label>
            </>}
            {needCam && <><CameraRules /><CameraSetup cam={cam} /></>}
          </div>
        )}
      </Modal>
    </div>
  );
}

/**
 * Điều khiển camera của học sinh: xin quyền, giữ luồng hình, đưa khung hình cho luồng nhận diện.
 * Không ghi hình, không chụp lưu, không gửi hình lên máy chủ. Chỉ phát ra trạng thái và sự kiện dạng chữ.
 */
import { useEffect, useState } from 'react';
import { uid } from '../lib/alarm';
import { CoverWatcher, DARK_LUMA, HeadWatcher, PHONE_SUSPECT, PHONE_SUSPECT_DOWN, PhoneWatcher, hasMoved, restAfter } from './decide';
import { FrameGrabber, type Frame } from './frame';
import type { Box, WorkerReply } from './detector.worker';

/**
 * idle: chưa bật · asking: đang chờ học sinh cho phép · loading: camera đã bật, đang tải bộ nhận diện · on: đang hoạt động
 * covered: bị che/tối đen · nodetect: camera bật nhưng máy không chạy được nhận diện
 * denied: bị từ chối quyền · missing: không có camera · lost: đang thi thì camera mất
 */
export type CamState = 'idle' | 'asking' | 'loading' | 'on' | 'covered' | 'nodetect' | 'denied' | 'missing' | 'lost';
export interface CamEvent { id: string; kind: 'phone' | 'covered' | 'off'; at: number; confidence?: number; detail?: string; ended?: boolean }

export const isRunning = (s: CamState) => s === 'loading' || s === 'on' || s === 'covered' || s === 'nodetect';
export const isFailed = (s: CamState) => s === 'denied' || s === 'missing' || s === 'lost';

/** Điện thoại và máy tính bảng được thi không cần camera (bản này chỉ hỗ trợ máy tính). */
export function isMobileDevice() {
  const n = navigator as any;
  if (typeof n.userAgentData?.mobile === 'boolean' && n.userAgentData.mobile) return true;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(n.userAgent) || (/Macintosh/.test(n.userAgent) && n.maxTouchPoints > 1);
}

const MIN_GAP = 700;
const ASK_TIMEOUT = 30_000;
const LOAD_TIMEOUT = 90_000;
const REPLY_TIMEOUT = 20_000;

/**
 * Dấu "đang nạp bộ nhận diện chính". Còn dấu khi mở lại trang nghĩa là trang vừa sập giữa chừng:
 * trong 30 phút sau đó chỉ dùng bộ nhẹ để học sinh không bị sập lặp lại lúc thi.
 */
const MARK = 'isql-cam-main';
function mainCrashed() {
  try {
    const at = Number(localStorage.getItem(MARK));
    if (at && Date.now() - at < 30 * 60_000) return true;
    localStorage.setItem(MARK, String(Date.now()));
  } catch { /* trình duyệt chặn lưu trữ */ }
  return false;
}
function mainSafe() { try { localStorage.removeItem(MARK); } catch { /* như trên */ } }

class CameraEngine {
  state: CamState = 'idle';
  stream: MediaStream | null = null;
  score = 0; box: Box | null = null; ms = 0; luma = 0; strong = false; private strongRuns = 0; private light = false;
  private onEvent: ((e: CamEvent) => void) | null = null;
  private listeners = new Set<() => void>();
  private video: HTMLVideoElement | null = null;
  private grabber: FrameGrabber | null = null;
  private worker: Worker | null = null;
  private phone = new PhoneWatcher();
  private cover = new CoverWatcher();
  private shot: Uint8ClampedArray | null = null; // hình thu nhỏ của khung vừa xem
  private head = new HeadWatcher(); private headId = '';
  /** Mức đang dùng để khoanh khung và báo nghi. */
  limit = PHONE_SUSPECT; faceMs = 0; faceOn = false;
  private phoneId = ''; private coverId = '';
  private timer: number | undefined; private guard: number | undefined;
  private run = 0;

  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  private ping() { this.listeners.forEach((f) => f()); }
  private set(s: CamState) { if (this.state !== s) { this.state = s; this.ping(); } }
  private emit(e: CamEvent) { this.onEvent?.(e); }

  /** Nối nơi nhận cảnh báo; nếu điện thoại đang ở trước camera từ trước đó thì báo ngay. */
  attach(f: ((e: CamEvent) => void) | null) {
    this.onEvent = f;
    if (this.phone.level !== 'none') this.emitPhone(Date.now());
    if (this.cover.covered) this.emit({ id: this.coverId, kind: 'covered', at: Date.now() });
    if (isFailed(this.state)) this.emit({ id: uid(), kind: 'off', at: Date.now(), detail: this.state });
  }

  async start() {
    if (isRunning(this.state) || this.state === 'asking') return;
    const run = ++this.run;
    if (!navigator.mediaDevices?.getUserMedia) { this.fail('missing'); return; }
    this.set('asking');
    // Hộp xin quyền bị bỏ qua hoặc bị trình duyệt ẩn: không để học sinh kẹt mãi ở đây.
    this.guard = window.setTimeout(() => { if (run === this.run) { this.run++; this.fail('denied'); } }, ASK_TIMEOUT);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 15 }, facingMode: 'user' } });
    } catch (e: any) {
      if (run !== this.run) return;
      clearTimeout(this.guard);
      this.fail(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'denied' : 'missing');
      return;
    }
    if (run !== this.run) { stream.getTracks().forEach((t) => t.stop()); return; }
    clearTimeout(this.guard);
    this.stream = stream;
    stream.getVideoTracks()[0].addEventListener('ended', () => { if (run === this.run) { this.release(); this.fail('lost'); } });
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.srcObject = stream; this.video = v;
    // Nằm trong trang (gần như trong suốt) để trình duyệt không ngừng giải mã hình.
    v.setAttribute('aria-hidden', 'true');
    v.style.cssText = 'position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none';
    document.body.appendChild(v);
    this.grabber = new FrameGrabber(v, stream.getVideoTracks()[0]);
    v.play().catch(() => {});
    this.set('loading');
    this.loadWorker(run);
  }

  /** Tắt hẳn camera (đèn camera tắt). */
  stop() { this.run++; this.release(); this.set('idle'); }

  private fail(s: 'denied' | 'missing' | 'lost') { this.set(s); this.emit({ id: uid(), kind: 'off', at: Date.now(), detail: s }); }

  private release() {
    clearTimeout(this.timer); clearTimeout(this.guard);
    this.closeEpisodes();
    if (this.worker && !this.light) mainSafe();
    this.strongRuns = 0;
    this.worker?.terminate(); this.worker = null;
    this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null;
    if (this.video) { this.video.srcObject = null; this.video.remove(); this.video = null; }
    this.grabber = null;
    this.phone = new PhoneWatcher(); this.phoneId = ''; this.head = new HeadWatcher(); this.cover = new CoverWatcher();
    this.score = 0; this.box = null;
  }

  private closeEpisodes() {
    this.endHead(Date.now());
    if (this.phone.level !== 'none') this.emit({ id: this.phoneId, kind: 'phone', at: Date.now(), ended: true });
    if (this.cover.covered) this.emit({ id: this.coverId, kind: 'covered', at: Date.now(), ended: true });
  }

  private noDetect(run: number) {
    if (run !== this.run) return;
    clearTimeout(this.timer); clearTimeout(this.guard);
    this.closeEpisodes(); this.phone = new PhoneWatcher(); this.phoneId = ''; this.head = new HeadWatcher(); this.cover = new CoverWatcher();
    this.worker?.terminate(); this.worker = null; this.box = null; this.score = 0;
    this.set('nodetect'); this.ping();
  }

  private loadWorker(run: number) {
    try { this.worker = new Worker(new URL('./detector.worker.ts', import.meta.url), { type: 'module', name: (this.light = mainCrashed()) ? 'light' : 'main' }); } catch { this.noDetect(run); return; }
    this.guard = window.setTimeout(() => this.noDetect(run), LOAD_TIMEOUT);
    this.worker.onerror = () => this.noDetect(run);
    this.worker.onmessage = (ev: MessageEvent<WorkerReply>) => {
      if (run !== this.run) return;
      const m = ev.data;
      if (m.type === 'fail') { console.warn('[camera]', m.message); this.noDetect(run); return; }
      clearTimeout(this.guard);
      if (m.type === 'ready') { this.set('on'); this.tick(run); return; }
      this.result(m);
      this.rest(run, performance.now() + restAfter(m.ms, m.score, this.phone.level === 'sure'));
    };
  }

  /** Chờ tới lượt kế tiếp, nhưng có chuyển động (vừa giơ tay lên) thì xem ngay. */
  private rest(run: number, until: number) {
    if (run !== this.run) return;
    const left = until - performance.now();
    if (left <= 0 || hasMoved(this.shot, this.grabber?.thumb() ?? null)) { this.tick(run); return; }
    this.timer = window.setTimeout(() => this.rest(run, until), Math.min(80, left));
  }

  private async tick(run: number) {
    if (run !== this.run || !this.worker || !this.grabber) return;
    this.shot = this.grabber.thumb();
    let f: Frame | null = null;
    try { f = await this.grabber.grab(); } catch { /* thử lại ở nhịp sau */ }
    if (run !== this.run || !this.worker) return;
    if (!f) { this.timer = window.setTimeout(() => this.tick(run), MIN_GAP); return; }
    this.luma = f.luma;
    this.worker.postMessage(f.image, [f.image.data.buffer]);
    this.guard = window.setTimeout(() => this.noDetect(run), REPLY_TIMEOUT);
  }

  private result(m: Extract<WorkerReply, { type: 'result' }>) {
    const now = Date.now();
    this.score = m.score; this.box = m.box; this.ms = m.ms; this.strong = m.strong;
    if (m.strong && ++this.strongRuns === 3) mainSafe();
    this.faceOn = m.face !== undefined; this.faceMs = m.faceMs;
    const h = m.face === undefined || this.luma < DARK_LUMA ? null : this.head.push(m.face, now);
    this.limit = this.head.down ? PHONE_SUSPECT_DOWN : PHONE_SUSPECT;
    const p = this.phone.push(m.score, now, this.limit);
    if (h === 'start' && this.phone.level === 'none') { this.headId = uid(); this.emit({ id: this.headId, kind: 'phone', at: now, detail: 'headdown' }); }
    if (h === 'end') this.endHead(now);
    if (p === 'suspect' || (p === 'sure' && !this.phoneId)) this.phoneId = uid();
    if (p === 'suspect' || p === 'sure') this.emitPhone(now);
    if (p === 'end') { this.emit({ id: this.phoneId, kind: 'phone', at: now, ended: true }); this.phoneId = ''; }
    const c = this.cover.push(this.luma, now);
    if (c === 'start') { this.coverId = uid(); this.emit({ id: this.coverId, kind: 'covered', at: now }); }
    if (c === 'end') this.emit({ id: this.coverId, kind: 'covered', at: now, ended: true });
    this.state = this.cover.covered ? 'covered' : 'on';
    this.ping();
  }

  private endHead(at: number) { if (this.headId) this.emit({ id: this.headId, kind: 'phone', at, detail: 'headdown', ended: true }); this.headId = ''; }
  get headDown() { return this.head.active; }
  get headAngle() { return this.head.rel; }
  get headReady() { return this.head.ready; }

  /** Cùng một mã cho cả lần: báo "nghi" trước, khi chắc thì gửi lại để nâng mức. */
  private emitPhone(at: number) { this.emit({ id: this.phoneId, kind: 'phone', at, confidence: this.score, detail: this.phone.level === 'suspect' ? 'suspect' : undefined }); }

  get phoneLevel() { return this.phone.level; }
}

export const camera = new CameraEngine();
if (typeof window !== 'undefined') window.addEventListener('pagehide', () => { if (camera.stream) camera.stop(); });

export function useCamera() {
  const [, tick] = useState(0);
  useEffect(() => { const un = camera.subscribe(() => tick((n) => n + 1)); return () => { un(); }; }, []);
  return camera;
}

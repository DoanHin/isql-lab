/**
 * Lấy một khung hình thành điểm ảnh trong bộ nhớ thường (ImageData). Không chuyển ảnh nằm trong card đồ họa
 * giữa các luồng vì trên một số máy thật ảnh đó thành màu đen.
 */
import { DARK_LUMA } from './decide';

const MAX_W = 640;
export interface Frame { image: ImageData; luma: number }

function lumaOf(d: Uint8ClampedArray) {
  let sum = 0, n = 0;
  for (let i = 0; i < d.length; i += 4 * 97) { sum += d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114; n++; }
  return n ? sum / n : 0;
}

export class FrameGrabber {
  private canvas = document.createElement('canvas');
  private g = this.canvas.getContext('2d', { willReadFrequently: true })!;
  private capture: any = null;
  private preferCapture = false;

  private small = document.createElement('canvas');
  private sg = this.small.getContext('2d', { willReadFrequently: true })!;

  /** Hình thu nhỏ 32×24, rất nhẹ, chỉ để biết có chuyển động. */
  thumb(): Uint8ClampedArray | null {
    if (this.video.readyState < 2) return null;
    if (this.small.width !== 32) { this.small.width = 32; this.small.height = 24; }
    try { this.sg.drawImage(this.video, 0, 0, 32, 24); return this.sg.getImageData(0, 0, 32, 24).data; } catch { return null; }
  }

  constructor(private video: HTMLVideoElement, track: MediaStreamTrack) {
    try { const C = (window as any).ImageCapture; if (C) this.capture = new C(track); } catch { /* trình duyệt không hỗ trợ */ }
  }
  private read(src: CanvasImageSource, w: number, h: number): Frame {
    const k = Math.min(1, MAX_W / w);
    const cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.g.fillStyle = '#000'; this.g.fillRect(0, 0, cw, ch);
    this.g.drawImage(src, 0, 0, cw, ch);
    const image = this.g.getImageData(0, 0, cw, ch);
    return { image, luma: lumaOf(image.data) };
  }
  private async fromCapture(): Promise<Frame | null> {
    if (!this.capture) return null;
    let timer = 0;
    try {
      const late = new Promise<null>((r) => { timer = window.setTimeout(() => r(null), 1500); });
      const grab: Promise<ImageBitmap | null> = this.capture.grabFrame();
      const bmp = await Promise.race([grab, late]);
      if (!bmp) { grab.then((b) => b?.close(), () => {}); return null; }
      try { return this.read(bmp, bmp.width, bmp.height); } finally { bmp.close(); }
    } catch { return null; } finally { clearTimeout(timer); }
  }
  /** Lấy từ video; nếu ra màu đen thì hỏi thẳng camera trước khi kết luận là camera tối. */
  async grab(): Promise<Frame | null> {
    const v = this.video;
    const ok = v.readyState >= 2 && v.videoWidth > 0;
    if (!ok) v.play().catch(() => {});
    if (this.preferCapture) { const c = await this.fromCapture(); if (c && c.luma >= DARK_LUMA) return c; }
    const a = ok ? this.read(v, v.videoWidth, v.videoHeight) : null;
    if (a && a.luma >= DARK_LUMA) { this.preferCapture = false; return a; }
    if (this.preferCapture) return a;
    const b = await this.fromCapture();
    if (b && (!a || b.luma > a.luma)) { this.preferCapture = b.luma >= DARK_LUMA; return b; }
    return a;
  }
}

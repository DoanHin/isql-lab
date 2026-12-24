/** Phần tính toán thuần túy của nhận diện (không cần trình duyệt) để kiểm thử được. */
import { PHONE_MIN } from './decide';

export interface Box { x: number; y: number; w: number; h: number }
/** score đã quy về cùng một thang: đạt PHONE_MIN nghĩa là đủ ngưỡng của loại đó. */
export interface Found { score: number; box: Box }

/** Mặt lưng điện thoại hay bị nhận thành "remote". Phòng thi không có điều khiển TV nên coi như điện thoại, nhưng không báo chỉ với một khung hình. */
const REMOTE_MAX = 0.59;
const LIMIT = { first: { phone: 0.35, remote: 0.55 }, second: { phone: 0.4, remote: 0.25 } };
export function rate(by: 'first' | 'second', kind: 'phone' | 'remote', raw: number) {
  const s = raw * (PHONE_MIN / LIMIT[by][kind]);
  return Math.min(kind === 'remote' ? REMOTE_MAX : 1, s);
}

/** Lật trái phải: cùng một điện thoại, hướng này nhận không ra thì hướng kia có thể nhận ra. */
export function mirror(data: Uint8ClampedArray, w: number, h: number) {
  const px = new Uint32Array(data.buffer, data.byteOffset, w * h);
  for (let y = 0; y < h; y++) px.subarray(y * w, (y + 1) * w).reverse();
}

export const YOLO_SIZE = 416;
/** Thu ảnh vào ô vuông 416, phần thừa màu xám, thứ tự màu xanh dương – lục – đỏ đúng như lúc mô hình được huấn luyện. */
export function toYoloInput(img: { data: Uint8ClampedArray; width: number; height: number }) {
  const N = YOLO_SIZE, { data, width: W, height: H } = img;
  const scale = Math.min(N / W, N / H), w = Math.floor(W * scale), h = Math.floor(H * scale);
  const input = new Float32Array(3 * N * N).fill(114);
  for (let y = 0; y < h; y++) {
    const sy = Math.min(H - 1, Math.max(0, (y + 0.5) / scale - 0.5)), y0 = Math.floor(sy), y1 = Math.min(H - 1, y0 + 1), fy = sy - y0;
    for (let x = 0; x < w; x++) {
      const sx = Math.min(W - 1, Math.max(0, (x + 0.5) / scale - 0.5)), x0 = Math.floor(sx), x1 = Math.min(W - 1, x0 + 1), fx = sx - x0;
      const a = (y0 * W + x0) * 4, b = (y0 * W + x1) * 4, c = (y1 * W + x0) * 4, d = (y1 * W + x1) * 4;
      for (let k = 0; k < 3; k++) {
        const top = data[a + k] * (1 - fx) + data[b + k] * fx, low = data[c + k] * (1 - fx) + data[d + k] * fx;
        input[(2 - k) * N * N + y * N + x] = top * (1 - fy) + low * fy;
      }
    }
  }
  return { input, scale };
}

const COLS = 85, REMOTE = 5 + 65, PHONE = 5 + 67;
/** Đọc kết quả: 3 lưới ô (8, 16, 32 điểm ảnh), mỗi ô 4 số vị trí, 1 điểm có vật, 80 điểm loại vật. */
export function readYolo(out: Float32Array, scale: number, W: number, H: number): Found[] {
  const found: Found[] = [];
  let i = 0;
  for (const stride of [8, 16, 32]) {
    const n = YOLO_SIZE / stride;
    for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++, i += COLS) {
      const score = Math.max(rate('second', 'phone', out[i + 4] * out[i + PHONE]), rate('second', 'remote', out[i + 4] * out[i + REMOTE]));
      if (score < 0.1) continue;
      const w = Math.exp(out[i + 2]) * stride / scale, h = Math.exp(out[i + 3]) * stride / scale;
      const cx = (out[i] + gx) * stride / scale, cy = (out[i + 1] + gy) * stride / scale;
      found.push({ score, box: { x: (cx - w / 2) / W, y: (cy - h / 2) / H, w: w / W, h: h / H } });
    }
  }
  return found;
}

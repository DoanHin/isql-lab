/** Phần tính toán thuần túy của nhận diện (không cần trình duyệt) để kiểm thử được. */
import { PHONE_MIN } from './decide';

export interface Box { x: number; y: number; w: number; h: number }
/** score đã quy về cùng một thang: đạt PHONE_MIN nghĩa là đủ ngưỡng của loại đó. */
export interface Found { score: number; box: Box }

/** Mặt lưng điện thoại hay bị nhận thành "remote". Phòng thi không có điều khiển TV nên coi như điện thoại. */
const LIMIT = { backup: { phone: 0.35, remote: 0.55 }, main: { phone: 0.35, remote: 0.35 } };
export const rate = (by: 'backup' | 'main', kind: 'phone' | 'remote', raw: number) => Math.min(1, raw * (PHONE_MIN / LIMIT[by][kind]));

export const YOLO_W = 640, YOLO_H = 480;
/** Thu ảnh vào khung 640×480, phần thừa màu xám, thứ tự màu xanh dương – lục – đỏ đúng như lúc mô hình được huấn luyện. */
export function toYoloInput(img: { data: Uint8ClampedArray; width: number; height: number }) {
  const { data, width: W, height: H } = img;
  const scale = Math.min(YOLO_W / W, YOLO_H / H), w = Math.floor(W * scale), h = Math.floor(H * scale);
  const input = new Float32Array(3 * YOLO_W * YOLO_H).fill(114);
  for (let y = 0; y < h; y++) {
    const sy = Math.min(H - 1, Math.max(0, (y + 0.5) / scale - 0.5)), y0 = Math.floor(sy), y1 = Math.min(H - 1, y0 + 1), fy = sy - y0;
    for (let x = 0; x < w; x++) {
      const sx = Math.min(W - 1, Math.max(0, (x + 0.5) / scale - 0.5)), x0 = Math.floor(sx), x1 = Math.min(W - 1, x0 + 1), fx = sx - x0;
      const a = (y0 * W + x0) * 4, b = (y0 * W + x1) * 4, c = (y1 * W + x0) * 4, d = (y1 * W + x1) * 4;
      for (let k = 0; k < 3; k++) {
        const top = data[a + k] * (1 - fx) + data[b + k] * fx, low = data[c + k] * (1 - fx) + data[d + k] * fx;
        input[((2 - k) * YOLO_H + y) * YOLO_W + x] = top * (1 - fy) + low * fy;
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
    const rows = YOLO_H / stride, cols = YOLO_W / stride;
    for (let gy = 0; gy < rows; gy++) for (let gx = 0; gx < cols; gx++, i += COLS) {
      const score = Math.max(rate('main', 'phone', out[i + 4] * out[i + PHONE]), rate('main', 'remote', out[i + 4] * out[i + REMOTE]));
      if (score < 0.1) continue;
      const w = Math.exp(out[i + 2]) * stride / scale, h = Math.exp(out[i + 3]) * stride / scale;
      const cx = (out[i] + gx) * stride / scale, cy = (out[i + 1] + gy) * stride / scale;
      found.push({ score, box: { x: (cx - w / 2) / W, y: (cy - h / 2) / H, w: w / W, h: h / H } });
    }
  }
  return found;
}

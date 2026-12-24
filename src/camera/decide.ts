/** Quy tắc quyết định thuần túy (không phụ thuộc trình duyệt) để kiểm thử được. */
export const PHONE_SUSPECT = 0.2; // từ mức này là khoanh khung và báo "Nghi có điện thoại" ngay, chỉ cần một khung hình
export const PHONE_MIN = 0.35;    // hai trong bốn khung gần nhất đạt mức này → "Phát hiện điện thoại"
export const PHONE_SURE = 0.5;    // một khung đạt mức này cũng đủ → "Phát hiện điện thoại"
const WINDOW = 4;
const NEED = 2;
const SURE_END = 3000;            // đã chắc: hạ máy xuống 3 giây rồi giơ lại là báo lần mới
const SUSPECT_END = 8000;         // mới nghi: chờ lâu hơn, để đồ vật lúc nhận lúc không chỉ báo một lần
export const DARK_LUMA = 14;     // độ sáng trung bình (0–255) coi như camera bị che
const DARK_FOR = 5000;           // tối liên tục 5 giây mới báo, để camera kịp tự chỉnh sáng lúc mới bật

/** Nghỉ bao lâu trước khung hình kế tiếp (có chuyển động thì xem ngay, không chờ hết): đang nghi thì xem lại ngay, máy yếu thì giãn theo. */
export function restAfter(ms: number, score: number, sure: boolean) {
  if (sure) return Math.max(700, ms * 0.7);
  if (score >= 0.1) return 50;
  return Math.min(1500, Math.max(200, ms * 0.7));
}

/** 'suspect' → 'sure' → 'end' (hoặc 'suspect' → 'end'). Mỗi lần chuyển mức chỉ trả về một lần. */
export class PhoneWatcher {
  private last: number[] = [];
  private seenAt = 0;
  level: 'none' | 'suspect' | 'sure' = 'none';
  push(score: number, now: number): 'suspect' | 'sure' | 'end' | null {
    this.last = [...this.last, score].slice(-WINDOW);
    if (score >= PHONE_SUSPECT) this.seenAt = now;
    if (this.level !== 'sure' && (score >= PHONE_SURE || (score >= PHONE_MIN && this.last.filter((s) => s >= PHONE_MIN).length >= NEED))) return (this.level = 'sure');
    if (this.level === 'none') return score >= PHONE_SUSPECT ? (this.level = 'suspect') : null;
    if (now - this.seenAt >= (this.level === 'sure' ? SURE_END : SUSPECT_END)) { this.level = 'none'; this.last = []; return 'end'; }
    return null;
  }
}

/** Có thay đổi đáng kể giữa hai hình thu nhỏ (độ sáng từng ô) hay không, ví dụ vừa giơ tay lên. */
export function hasMoved(a: Uint8ClampedArray | null, b: Uint8ClampedArray | null) {
  if (!a || !b || a.length !== b.length) return false;
  let n = 0;
  for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i + 1] - b[i + 1]) > 25) n++;
  return n >= a.length / 4 * 0.04;
}

export class CoverWatcher {
  private since: number | null = null;
  covered = false;
  push(luma: number, now: number): 'start' | 'end' | null {
    if (luma >= DARK_LUMA) {
      this.since = null;
      if (!this.covered) return null;
      this.covered = false; return 'end';
    }
    this.since ??= now;
    if (!this.covered && now - this.since >= DARK_FOR) { this.covered = true; return 'start'; }
    return null;
  }
}

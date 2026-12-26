/** Quy tắc quyết định thuần túy (không phụ thuộc trình duyệt) để kiểm thử được. */
export const PHONE_SUSPECT = 0.2; // từ mức này là khoanh khung và báo "Nghi có điện thoại" ngay, chỉ cần một khung hình
export const PHONE_MIN = 0.35;    // hai trong bốn khung gần nhất đạt mức này → "Phát hiện điện thoại"
export const PHONE_SURE = 0.5;    // một khung đạt mức này cũng đủ → "Phát hiện điện thoại"
export const PHONE_SUSPECT_DOWN = 0.12; // học sinh đang cúi mặt thì chỉ cần mức này đã báo nghi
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
  push(score: number, now: number, limit = PHONE_SUSPECT): 'suspect' | 'sure' | 'end' | null {
    this.last = [...this.last, score].slice(-WINDOW);
    if (score >= limit) this.seenAt = now;
    if (this.level !== 'sure' && (score >= PHONE_SURE || (score >= PHONE_MIN && this.last.filter((s) => s >= PHONE_MIN).length >= NEED))) return (this.level = 'sure');
    if (this.level === 'none') return score >= limit ? (this.level = 'suspect') : null;
    if (now - this.seenAt >= (this.level === 'sure' ? SURE_END : SUSPECT_END)) { this.level = 'none'; this.last = []; return 'end'; }
    return null;
  }
}

export const HEAD_ANGLE = 20;     // cúi thêm từng này độ so với tư thế nhìn màn hình thường ngày của chính học sinh đó
export const HEAD_FOR = 5000;     // cúi liên tục từng này mới nhắc, vì ai cũng cúi nhìn bàn phím vài giây
const HEAD_AGAIN = 30_000;        // hai lần nhắc cách nhau ít nhất 30 giây
const HEAD_LEARN = 8;             // cần ngần này hình thấy mặt để biết tư thế thường ngày

/** Độ cúi: góc đầu cộng thêm mắt nhìn xuống (0–1, coi như tối đa 25 độ). */
export const downAngle = (pitch: number, eyesDown: number) => pitch + 25 * eyesDown;

/**
 * Cúi mặt lâu. Camera mỗi máy đặt một góc nên so với chính học sinh, không so với một góc cố định.
 * Cúi sâu thì camera mất mặt, nên không thấy mặt cũng tính.
 */
export class HeadWatcher {
  private angles: number[] = [];
  private since: number | null = null;
  private ups = 0;
  private alertedAt = -Infinity;
  active = false;
  /** Đang cúi thêm bao nhiêu độ so với bình thường; null là không thấy mặt hoặc chưa biết tư thế thường ngày. */
  rel: number | null = null;
  get ready() { return this.angles.length >= HEAD_LEARN; }
  get down() { return this.since !== null; }
  push(angle: number | null, now: number): 'start' | 'end' | null {
    if (angle !== null) this.angles = [...this.angles, angle].slice(-300);
    if (!this.ready) return null;
    // Lấy mức thấp hơn trung vị một chút để cúi nhiều cũng không làm lệch tư thế chuẩn.
    const base = [...this.angles].sort((a, b) => a - b)[Math.floor(this.angles.length * 0.35)];
    this.rel = angle === null ? null : angle - base;
    if (this.rel === null || this.rel >= HEAD_ANGLE) { this.since ??= now; this.ups = 0; }
    else if (this.since !== null && ++this.ups >= 2) { // một hình lẻ nhìn lên thì chưa tính là đã ngẩng
      this.since = null; this.ups = 0;
      if (this.active) { this.active = false; return 'end'; }
    }
    if (!this.active && this.since !== null && !this.ups && now - this.since >= HEAD_FOR && now - this.alertedAt >= HEAD_AGAIN) { this.active = true; this.alertedAt = now; return 'start'; }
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

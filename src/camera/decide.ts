/** Quy tắc quyết định thuần túy (không phụ thuộc trình duyệt) để kiểm thử được. */
export const PHONE_MIN = 0.35;   // điểm tin cậy tối thiểu của một khung hình
export const PHONE_SURE = 0.5;   // đủ chắc để báo ngay chỉ với một khung hình
const WINDOW = 4;                // xét 4 khung hình gần nhất…
const NEED = 2;                  // …cần ít nhất 2 khung thấy điện thoại
const END_AFTER = 6000;          // không thấy nữa trong 6 giây → kết thúc lần phát hiện
export const DARK_LUMA = 14;     // độ sáng trung bình (0–255) coi như camera bị che
const DARK_FOR = 5000;           // tối liên tục 5 giây mới báo, để camera kịp tự chỉnh sáng lúc mới bật

/** Nghỉ bao lâu trước khung hình kế tiếp: nghi có điện thoại thì xem lại ngay, đã báo rồi thì thưa ra, máy yếu thì giãn theo. */
export function restAfter(ms: number, score: number, active: boolean) {
  if (active) return Math.max(1000, ms);
  if (score >= 0.2) return 50;
  return Math.min(1500, Math.max(200, ms * 0.5));
}

export class PhoneWatcher {
  private last: number[] = [];
  private seenAt = 0;
  active = false;
  /** Trả về 'start' khi bắt đầu một lần phát hiện mới, 'end' khi điện thoại đã biến mất. */
  push(score: number, now: number): 'start' | 'end' | null {
    this.last = [...this.last, score].slice(-WINDOW);
    if (score >= PHONE_MIN) this.seenAt = now;
    if (!this.active) {
      if (score >= PHONE_SURE || (score >= PHONE_MIN && this.last.filter((s) => s >= PHONE_MIN).length >= NEED)) { this.active = true; return 'start'; }
      return null;
    }
    if (now - this.seenAt >= END_AFTER) { this.active = false; this.last = []; return 'end'; }
    return null;
  }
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

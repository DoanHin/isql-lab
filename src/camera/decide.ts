/** Quy tắc quyết định thuần túy (không phụ thuộc trình duyệt) để kiểm thử được. */
export const PHONE_MIN = 0.35;   // điểm tin cậy tối thiểu của một khung hình
export const PHONE_SURE = 0.6;   // đủ chắc để báo ngay chỉ với một khung hình
const WINDOW = 4;                // xét 4 khung hình gần nhất…
const NEED = 2;                  // …cần ít nhất 2 khung thấy điện thoại
const END_AFTER = 6000;          // không thấy nữa trong 6 giây → kết thúc lần phát hiện
export const DARK_LUMA = 14;     // độ sáng trung bình (0–255) coi như camera bị che
const DARK_FRAMES = 6;             // khoảng 5 giây, đủ để camera tự chỉnh sáng lúc mới bật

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
  private dark = 0;
  covered = false;
  push(luma: number): 'start' | 'end' | null {
    this.dark = luma < DARK_LUMA ? this.dark + 1 : 0;
    if (!this.covered && this.dark >= DARK_FRAMES) { this.covered = true; return 'start'; }
    if (this.covered && this.dark === 0) { this.covered = false; return 'end'; }
    return null;
  }
}

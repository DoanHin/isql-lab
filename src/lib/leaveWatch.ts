/**
 * Nhận biết học sinh rời khỏi trang thi:
 * - Mọi thiết bị: trang bị ẩn (chuyển tab, thu nhỏ trình duyệt, chuyển ứng dụng).
 * - Chỉ máy tính: sang cửa sổ khác từ 3 giây dù trang thi vẫn hiển thị. Không dùng trên máy cảm ứng vì
 *   bàn phím ảo và thao tác zoom cũng làm trang mất tiêu điểm.
 *
 * Trên điện thoại, chụm hai ngón để thu nhỏ có thể làm trình duyệt mở danh sách tab, khiến trang bị ẩn thoáng qua.
 * Vì vậy trên máy cảm ứng có khoảng chờ: quay lại trước khi hết khoảng chờ thì không tính.
 * Khoảng chờ chỉ bỏ qua lần ẩn quá ngắn; nếu rời lâu hơn, thời điểm rời vẫn là lúc trang bắt đầu bị ẩn.
 */
export const TOUCH_GRACE_MS = 1000;
export const PINCH_GRACE_MS = 3000;
export const PINCH_RECENT_MS = 2000;
export const BLUR_MS = 3000;

export interface Episode { id: string; at: number; signal: 'visibility' | 'blur' }
interface Options {
  touch: boolean;
  newId: () => string;
  isFocused: () => boolean;
  /** Đúng khi hộp thoại do chính trang thi mở (ví dụ xin quyền camera) đang hiện: chưa tính, kiểm tra lại sau. */
  isPrompting?: () => boolean;
  onLeave: (e: Episode) => void;
  onReturn: (e: Episode, at: number) => void;
  /** Lưu lần ẩn đang chờ, phòng khi trình duyệt đóng băng rồi hủy trang trước khi hết khoảng chờ. */
  savePending?: (p: (Episode & { grace: number }) | null) => void;
}

export function createLeaveWatcher(o: Options) {
  let lastPinch = -Infinity;
  let pending: (Episode & { grace: number }) | null = null;
  let current: Episode | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let blurTimer: ReturnType<typeof setTimeout> | null = null;

  const clearPending = () => { if (timer) clearTimeout(timer); timer = null; pending = null; o.savePending?.(null); };
  const clearBlur = () => { if (blurTimer) clearTimeout(blurTimer); blurTimer = null; };
  const commit = () => {
    if (!pending) return;
    const e: Episode = { id: pending.id, at: pending.at, signal: 'visibility' };
    clearPending();
    current = e;
    o.onLeave(e);
  };
  const back = () => {
    clearBlur();
    if (!current) return;
    const e = current; current = null;
    o.onReturn(e, Date.now());
  };
  return {
    pinch() { lastPinch = Date.now(); },
    hidden() {
      clearBlur();
      if (pending || current) return;
      const at = Date.now();
      const grace = !o.touch ? 0 : at - lastPinch <= PINCH_RECENT_MS ? PINCH_GRACE_MS : TOUCH_GRACE_MS;
      pending = { id: o.newId(), at, grace, signal: 'visibility' };
      if (!grace) return commit();
      o.savePending?.(pending);
      timer = setTimeout(commit, grace);
    },
    visible() {
      const at = Date.now();
      // Điện thoại thường đóng băng hẹn giờ khi trang bị ẩn nên phải tự tính lại thời gian đã rời.
      if (pending) { if (at - pending.at >= pending.grace) commit(); else return clearPending(); }
      // Máy tính: trang hiện lại nhưng học sinh vẫn ở cửa sổ khác thì chưa tính là đã quay lại.
      if (o.touch || o.isFocused()) back();
    },
    blurred() {
      if (o.touch || pending || current) return;
      clearBlur();
      let at = Date.now();
      const check = () => {
        blurTimer = null;
        if (o.isFocused()) return;
        if (o.isPrompting?.()) { at = Date.now(); blurTimer = setTimeout(check, BLUR_MS); return; }
        current = { id: o.newId(), at, signal: 'blur' };
        o.onLeave(current);
      };
      blurTimer = setTimeout(check, BLUR_MS);
    },
    focused() { if (!o.touch) back(); },
    /** Trang đã bị hủy khi đang ẩn: lần ẩn đó được tính nếu đã quá khoảng chờ. */
    restore(p: (Episode & { grace: number }) | null) {
      o.savePending?.(null);
      if (!p || typeof p.id !== 'string' || !(Date.now() - p.at >= p.grace)) return;
      const e: Episode = { id: p.id, at: p.at, signal: 'visibility' };
      o.onLeave(e);
      o.onReturn(e, Date.now());
    },
    stop() { clearBlur(); if (timer) clearTimeout(timer); timer = null; },
  };
}

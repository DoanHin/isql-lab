/**
 * Nhận biết học sinh THOÁT khỏi trang thi. Chỉ dựa vào việc trang bị ẩn (chuyển tab, thu nhỏ trình duyệt,
 * chuyển ứng dụng); không dùng tín hiệu mất tiêu điểm vì bàn phím ảo, hộp thoại, thao tác zoom cũng gây ra.
 *
 * Trên điện thoại, chụm hai ngón để thu nhỏ có thể làm trình duyệt mở danh sách tab, khiến trang bị ẩn thoáng qua.
 * Vì vậy trên máy cảm ứng có khoảng chờ: quay lại trước khi hết khoảng chờ thì không tính.
 * Khoảng chờ chỉ bỏ qua lần ẩn quá ngắn; nếu rời lâu hơn, thời điểm rời vẫn là lúc trang bắt đầu bị ẩn.
 */
export const TOUCH_GRACE_MS = 1000;
export const PINCH_GRACE_MS = 3000;
export const PINCH_RECENT_MS = 2000;

export interface Episode { id: string; at: number }
interface Options {
  touch: boolean;
  newId: () => string;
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

  const clearPending = () => { if (timer) clearTimeout(timer); timer = null; pending = null; o.savePending?.(null); };
  const commit = () => {
    if (!pending) return;
    const e = { id: pending.id, at: pending.at };
    clearPending();
    current = e;
    o.onLeave(e);
  };
  return {
    pinch() { lastPinch = Date.now(); },
    hidden() {
      if (pending || current) return;
      const at = Date.now();
      const grace = !o.touch ? 0 : at - lastPinch <= PINCH_RECENT_MS ? PINCH_GRACE_MS : TOUCH_GRACE_MS;
      pending = { id: o.newId(), at, grace };
      if (!grace) return commit();
      o.savePending?.(pending);
      timer = setTimeout(commit, grace);
    },
    visible() {
      const at = Date.now();
      // Điện thoại thường đóng băng hẹn giờ khi trang bị ẩn nên phải tự tính lại thời gian đã rời.
      if (pending) { if (at - pending.at >= pending.grace) commit(); else return clearPending(); }
      if (!current) return;
      const e = current; current = null;
      o.onReturn(e, at);
    },
    /** Trang đã bị hủy khi đang ẩn: lần ẩn đó được tính nếu đã quá khoảng chờ. */
    restore(p: (Episode & { grace: number }) | null) {
      o.savePending?.(null);
      if (!p || typeof p.id !== 'string' || !(Date.now() - p.at >= p.grace)) return;
      o.onLeave({ id: p.id, at: p.at });
      o.onReturn({ id: p.id, at: p.at }, Date.now());
    },
    stop() { if (timer) clearTimeout(timer); timer = null; },
  };
}

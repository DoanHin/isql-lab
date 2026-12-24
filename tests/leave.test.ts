import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLeaveWatcher } from '../src/lib/leaveWatch.js';
import { resizeSteps, setStep, stepsOf } from '../src/lib/penalty.js';
import { ruleFor } from '../server/exam/engine.js';

describe('Nhận biết thoát trang thi', () => {
  let log: string[]; let saved: any; let n: number; let focus: boolean; let prompting: boolean;
  const make = (touch: boolean) => createLeaveWatcher({
    touch, isFocused: () => focus, isPrompting: () => prompting, newId: () => `e${++n}`, onLeave: (e) => log.push(`leave ${e.id} ${e.at}`), onReturn: (e, at) => log.push(`return ${e.id} ${at}`), savePending: (p) => { saved = p; },
  });
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(100_000); log = []; saved = null; n = 0; focus = true; prompting = false; });
  afterEach(() => { vi.useRealTimers(); });

  it('chụm hai ngón làm trang ẩn thoáng qua thì không tính', () => {
    const w = make(true);
    w.pinch(); w.hidden(); vi.advanceTimersByTime(2500); w.visible(); vi.advanceTimersByTime(10_000);
    expect(log).toEqual([]); expect(saved).toBeNull();
  });
  it('chụm hai ngón rồi rời trang lâu thì vẫn tính, từ lúc bắt đầu ẩn', () => {
    const w = make(true);
    w.pinch(); w.hidden(); vi.advanceTimersByTime(8000); w.visible();
    expect(log).toEqual(['leave e1 100000', 'return e1 108000']);
  });
  it('chuyển ứng dụng trên điện thoại vẫn tính, kể cả khi hẹn giờ bị đóng băng', () => {
    const w = make(true);
    w.hidden(); vi.setSystemTime(105_000); w.visible();
    expect(log).toEqual(['leave e1 100000', 'return e1 105000']);
  });
  it('máy tính: chuyển tab tính ngay, một lần rời chỉ tính một', () => {
    const w = make(false);
    w.hidden(); w.hidden(); expect(log).toEqual(['leave e1 100000']);
    vi.advanceTimersByTime(500); w.visible(); w.visible();
    expect(log).toHaveLength(2);
  });
  it('máy tính: sang cửa sổ khác từ 3 giây thì tính, dưới 3 giây thì không', () => {
    const w = make(false);
    focus = false; w.blurred(); vi.advanceTimersByTime(2000); focus = true; w.focused(); vi.advanceTimersByTime(5000);
    expect(log).toEqual([]);
    focus = false; w.blurred(); vi.advanceTimersByTime(5000);
    w.hidden(); w.visible(); // ẩn rồi hiện trong lúc vẫn ở cửa sổ khác: cùng một lần rời
    focus = true; w.focused();
    expect(log).toEqual(['leave e1 107000', 'return e1 112000']);
  });
  it('điện thoại: mất tiêu điểm khi zoom hoặc mở bàn phím không tính', () => {
    const w = make(true); focus = false; w.blurred(); vi.advanceTimersByTime(30_000); expect(log).toEqual([]);
  });
  it('hộp xin quyền camera không tính; đóng hộp mà vẫn ở cửa sổ khác thì tính', () => {
    const w = make(false); focus = false; prompting = true; w.blurred(); vi.advanceTimersByTime(20_000); expect(log).toEqual([]);
    prompting = false; vi.advanceTimersByTime(3000); expect(log).toHaveLength(1);
  });
  it('trang bị hủy khi đang ẩn thì tính khi mở lại', () => {
    const w = make(true); w.hidden(); const p = saved; w.stop();
    vi.setSystemTime(160_000); make(true).restore(p);
    expect(log).toEqual(['leave e1 100000', 'return e1 160000']);
  });
});

describe('Mức xử lí vi phạm', () => {
  it('đề cũ giữ cách tính cũ; đề mới theo số lần giáo viên chọn', () => {
    const old = stepsOf({ penalty_steps: null, lock_penalty: 0.6 });
    expect([1, 2, 3, 4].map((i) => [ruleFor(i, old).rate, ruleFor(i, old).lock])).toEqual([[0, false], [0.2, false], [0.5, false], [0.6, true]]);
    expect([1, 2].map((i) => [ruleFor(i, [0, 0.3]).rate, ruleFor(i, [0, 0.3]).lock])).toEqual([[0, false], [0.3, true]]);
    expect(ruleFor(1, [0, 0.3]).message).toMatch(/lần thứ 2, bài thi sẽ tự động kết thúc/);
  });
  it('đổi số lần và mức trừ trên giao diện', () => {
    expect(resizeSteps([0, 0.2, 0.5, 0.5], 2)).toEqual([0, 0.5]);
    expect(resizeSteps([0, 0.5], 4)).toEqual([0, 0, 0, 0.5]);
    expect(setStep([0, 0.2, 0.5], 1, 0.75)).toEqual([0, 0.75, 0.75]);
  });
});

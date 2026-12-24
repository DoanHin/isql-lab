import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLeaveWatcher } from '../src/lib/leaveWatch.js';
import { resizeSteps, setStep, stepsOf } from '../src/lib/penalty.js';
import { ruleFor } from '../server/exam/engine.js';

describe('Nhận biết thoát trang thi', () => {
  let log: string[]; let saved: any; let n: number;
  const make = (touch: boolean) => createLeaveWatcher({
    touch, newId: () => `e${++n}`, onLeave: (e) => log.push(`leave ${e.id} ${e.at}`), onReturn: (e, at) => log.push(`return ${e.id} ${at}`), savePending: (p) => { saved = p; },
  });
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(100_000); log = []; saved = null; n = 0; });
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

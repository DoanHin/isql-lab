import { describe, expect, it } from 'vitest';
import { CoverWatcher, PhoneWatcher } from '../src/camera/decide';

const feed = (scores: number[]) => { const w = new PhoneWatcher(); return scores.map((s, i) => w.push(s, i * 1000)); };
describe('Quy tắc phát hiện điện thoại', () => {
  it('một khung hình mờ nhạt đơn lẻ thì không báo', () => expect(feed([0, 0.4, 0, 0, 0, 0.4]).some(Boolean)).toBe(false));
  it('hai trong bốn khung gần nhất thì báo một lần', () => expect(feed([0.4, 0, 0.4, 0.5, 0.5]).filter((x) => x === 'start').length).toBe(1));
  it('thấy rất rõ thì báo ngay khung đầu tiên', () => expect(feed([0.7])[0]).toBe('start'));
  it('biến mất 6 giây thì kết thúc, giơ lại thì báo lần mới', () => {
    const r = feed([0.7, 0, 0, 0, 0, 0, 0, 0.7]);
    expect(r.filter(Boolean)).toEqual(['start', 'end', 'start']);
  });
  it('camera bị che kéo dài thì báo, một khung tối thì không', () => {
    const c = new CoverWatcher();
    expect([5, 80, 5, 5, 5, 5, 5, 5, 80].map((l, i) => c.push(l, i * 1000)).filter(Boolean)).toEqual(['start', 'end']);
  });
});

import { describe, expect, it } from 'vitest';
import { CoverWatcher, HeadWatcher, PhoneWatcher, hasMoved } from '../src/camera/decide';

const feed = (scores: number[]) => { const w = new PhoneWatcher(); return scores.map((s, i) => w.push(s, i * 1000)); };
describe('Quy tắc phát hiện điện thoại', () => {
  it('vừa đủ khoanh khung là báo nghi ngay, một lần', () => expect(feed([0, 0.1, 0.22, 0.25, 0]).filter(Boolean)).toEqual(['suspect']));
  it('hai trong bốn khung gần nhất đạt mức thì nâng lên phát hiện', () => expect(feed([0.4, 0, 0.4, 0.5, 0.5]).filter(Boolean)).toEqual(['suspect', 'sure']));
  it('thấy rất rõ thì phát hiện ngay khung đầu tiên', () => expect(feed([0.7])[0]).toBe('sure'));
  it('hạ xuống 3 giây rồi giơ lại thì báo lần mới', () => expect(feed([0.7, 0, 0, 0, 0.7]).filter(Boolean)).toEqual(['sure', 'end', 'sure']));
  it('đồ vật lúc nghi lúc không chỉ báo một lần', () => expect(feed([0.22, 0, 0, 0, 0.22, 0, 0, 0, 0.22]).filter(Boolean)).toEqual(['suspect']));
  it('nhận ra chuyển động, bỏ qua nhiễu nhỏ', () => {
    const a = new Uint8ClampedArray(32 * 24 * 4).fill(100), b = a.slice(), c = a.slice().fill(108); b.fill(200, 0, 400);
    expect([hasMoved(a, b), hasMoved(a, c), hasMoved(null, a)]).toEqual([true, false, false]);
  });
  it('camera bị che kéo dài thì báo, một khung tối thì không', () => {
    const c = new CoverWatcher();
    expect([5, 80, 5, 5, 5, 5, 5, 5, 80].map((l, i) => c.push(l, i * 1000)).filter(Boolean)).toEqual(['start', 'end']);
  });
  const head = (a: (number | null)[]) => { const w = new HeadWatcher(); return [...Array(10).fill(12), ...a].map((x, i) => w.push(x, i * 1000)).filter(Boolean); };
  it('cúi liên tục hơn 5 giây thì nhắc, cúi sâu mất mặt cũng tính', () => {
    expect(head([40, 41, 40, 42, 40, 41, 12, 12])).toEqual(['start', 'end']);
    expect(head([40, null, null, null, null, null, 12, 12])).toEqual(['start', 'end']);
  });
  it('cúi nhìn bàn phím vài giây hoặc nghiêng nhẹ thì không nhắc', () => {
    expect(head([40, 40, 40, 12, 12, 40, 40, 40, 12, 12])).toEqual([]);
    expect(head(Array(20).fill(26))).toEqual([]);
  });
  it('chưa từng thấy mặt thì không nhắc', () => { const w = new HeadWatcher(); expect(Array.from({ length: 30 }, (_, i) => w.push(null, i * 1000)).some(Boolean)).toBe(false); });
  it('đang cúi thì mức nghi có điện thoại thấp hơn', () => { const w = new PhoneWatcher(); expect([w.push(0.13, 0), w.push(0.13, 1000, 0.12)]).toEqual([null, 'suspect']); });
});

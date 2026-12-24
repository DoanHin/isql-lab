import { describe, expect, it } from 'vitest';
import { PHONE_MIN, PHONE_SURE } from '../src/camera/decide';
import { mirror, rate, readYolo, toYoloInput } from '../src/camera/vision';

describe('camera: hai bộ nhận diện', () => {
  it('đưa điểm về cùng một ngưỡng, "remote" không bao giờ tự đủ chắc với một khung hình', () => {
    expect(rate('first', 'phone', 0.35)).toBeCloseTo(PHONE_MIN);
    expect(rate('second', 'remote', 0.25)).toBeCloseTo(PHONE_MIN);
    expect(rate('second', 'remote', 1)).toBeLessThan(PHONE_SURE);
  });
  it('lật trái phải đúng từng hàng', () => {
    const d = new Uint8ClampedArray([1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4]);
    mirror(d, 2, 2);
    expect([d[0], d[4], d[8], d[12]]).toEqual([2, 1, 4, 3]);
  });
  it('ảnh vào đúng thứ tự màu và phần thừa màu xám', () => {
    const data = new Uint8ClampedArray(640 * 480 * 4); for (let i = 0; i < data.length; i += 4) data[i] = 200;
    const { input, scale } = toYoloInput({ data, width: 640, height: 480 }), n = 416 * 416;
    expect(scale).toBeCloseTo(0.65); expect([input[0], input[n], input[2 * n], input[n - 1]]).toEqual([0, 0, 200, 114]);
  });
  it('đọc đúng vị trí điện thoại', () => {
    const out = new Float32Array(3549 * 85), i = (52 * 52 + 26 * 26 + 6 * 13 + 6) * 85; // ô giữa của lưới 32
    out[i] = 0.5; out[i + 1] = 0.5; out[i + 4] = 1; out[i + 5 + 67] = 0.8;
    const [f] = readYolo(out, 1, 416, 416);
    expect(f.score).toBeCloseTo(0.7); expect(f.box.x + f.box.w / 2).toBeCloseTo(0.5); expect(f.box.y + f.box.h / 2).toBeCloseTo(0.5);
  });
});

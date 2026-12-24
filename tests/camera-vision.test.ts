import { describe, expect, it } from 'vitest';
import { PHONE_MIN, restAfter } from '../src/camera/decide';
import { rate, readYolo, toYoloInput } from '../src/camera/vision';

describe('camera: nhận diện', () => {
  it('đưa điểm về cùng một ngưỡng', () => {
    expect(rate('backup', 'phone', 0.35)).toBeCloseTo(PHONE_MIN);
    expect(rate('backup', 'remote', 0.55)).toBeCloseTo(PHONE_MIN);
    expect(rate('main', 'remote', 0.35)).toBeCloseTo(PHONE_MIN);
  });
  it('nghi có điện thoại thì xem lại ngay, máy yếu thì giãn ra', () => {
    expect(restAfter(500, 0.3, false)).toBeLessThan(100);
    expect(restAfter(500, 0, false)).toBe(250);
    expect(restAfter(9000, 0, false)).toBe(1500);
    expect(restAfter(500, 0.9, true)).toBe(1000);
  });
  it('ảnh vào đúng thứ tự màu và phần thừa màu xám', () => {
    const data = new Uint8ClampedArray(640 * 480 * 4); for (let i = 0; i < data.length; i += 4) data[i] = 200;
    const { input, scale } = toYoloInput({ data, width: 640, height: 480 }), n = 640 * 480;
    expect(scale).toBe(1); expect([input[0], input[n], input[2 * n]]).toEqual([0, 0, 200]);
  });
  it('ảnh 16:9: phần thừa màu xám ở dưới', () => {
    const { input } = toYoloInput({ data: new Uint8ClampedArray(640 * 360 * 4), width: 640, height: 360 });
    expect([input[359 * 640], input[360 * 640]]).toEqual([0, 114]);
  });
  it('đọc đúng vị trí điện thoại', () => {
    const out = new Float32Array(6300 * 85), i = (80 * 60 + 40 * 30 + 7 * 20 + 10) * 85; // lưới 32, hàng 7, cột 10
    out[i] = 0.5; out[i + 1] = 0.5; out[i + 4] = 1; out[i + 5 + 67] = 0.8;
    const [f] = readYolo(out, 1, 640, 480);
    expect(f.score).toBeCloseTo(0.8); expect(f.box.x + f.box.w / 2).toBeCloseTo(10.5 / 20); expect(f.box.y + f.box.h / 2).toBeCloseTo(7.5 / 15);
  });
});

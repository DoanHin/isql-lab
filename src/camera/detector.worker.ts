/**
 * Nhận diện điện thoại trong một luồng riêng để không làm giật trang làm bài.
 * Khung hình chỉ nằm trong bộ nhớ của máy học sinh: xử lý xong là bỏ, không lưu và không gửi đi đâu.
 * Hai bộ nhận diện cùng xem một khung hình; khung chẵn xem hình gốc, khung lẻ xem hình lật trái phải.
 */
import { ObjectDetector } from '@mediapipe/tasks-vision';
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.js?url';
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url';
import modelAssetPath from './efficientdet_lite2_int8.tflite?url';
import { mirror, rate, type Box, type Found } from './vision';

export type { Box };
export type WorkerReply = { type: 'ready' } | { type: 'fail'; message: string } | { type: 'result'; score: number; box: Box | null; ms: number; both: boolean };

/** Máy quá yếu (trung bình trên 2,5 giây mỗi hình) thì chỉ dùng bộ thứ nhất. */
const TOO_SLOW = 2500;
const reply = (m: WorkerReply) => (self as unknown as Worker).postMessage(m);
let detector: ObjectDetector | null = null;
let second: ((img: ImageData) => Promise<Found[]>) | null = null;
let flip = false, avg = 0;

ObjectDetector.createFromOptions({ wasmLoaderPath, wasmBinaryPath }, {
  baseOptions: { modelAssetPath, delegate: 'CPU' }, runningMode: 'IMAGE', scoreThreshold: 0.2, maxResults: 5, categoryAllowlist: ['cell phone', 'remote'],
}).then((d) => {
  detector = d; reply({ type: 'ready' });
  // Bộ thứ hai tải sau; không tải được thì bộ thứ nhất vẫn chạy một mình.
  import('./second').then(async (m) => { await m.loadSecond(); second = m.detectSecond; }).catch((e) => console.warn('[camera] second', e));
}, (e) => reply({ type: 'fail', message: String(e?.message || e) }));

self.onmessage = async (ev: MessageEvent<ImageData>) => {
  const img = ev.data;
  try {
    const t = performance.now();
    if (flip) mirror(img.data, img.width, img.height);
    const found: Found[] = detector!.detect(img).detections.map((d) => {
      const c = d.categories[0], b = d.boundingBox;
      return { score: rate('first', c?.categoryName === 'remote' ? 'remote' : 'phone', c?.score ?? 0), box: { x: (b?.originX ?? 0) / img.width, y: (b?.originY ?? 0) / img.height, w: (b?.width ?? 0) / img.width, h: (b?.height ?? 0) / img.height } };
    });
    const both = !!second;
    if (second) { try { found.push(...await second(img)); } catch (e) { console.warn('[camera] second', e); second = null; } }
    let best: Found | null = null;
    for (const f of found) if (!best || f.score > best.score) best = f;
    if (best && flip) best.box.x = 1 - best.box.x - best.box.w;
    flip = !flip;
    const ms = performance.now() - t;
    if (both) { avg = avg ? avg * 0.8 + ms * 0.2 : ms; if (avg > TOO_SLOW) second = null; }
    reply({ type: 'result', score: best?.score ?? 0, box: best?.box ?? null, ms, both });
  } catch (e: any) { reply({ type: 'fail', message: String(e?.message || e) }); }
};

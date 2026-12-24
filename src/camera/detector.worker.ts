/**
 * Nhận diện điện thoại trong một luồng riêng để không làm giật trang làm bài.
 * Khung hình chỉ nằm trong bộ nhớ của máy học sinh: xử lý xong là bỏ, không lưu và không gửi đi đâu.
 * Bộ nhẹ (EfficientDet) chạy trước cho có ngay; bộ chính (YOLOX-m) tải xong thì thay. Bộ chính lỗi hoặc máy quá yếu thì quay về bộ nhẹ.
 */
import { ObjectDetector } from '@mediapipe/tasks-vision';
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.js?url';
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url';
import modelAssetPath from './efficientdet_lite2_int8.tflite?url';
import { rate, type Box, type Found } from './vision';

export type { Box };
export type WorkerReply = { type: 'ready' } | { type: 'fail'; message: string } | { type: 'result'; score: number; box: Box | null; ms: number; strong: boolean };

/** Máy quá yếu (trung bình trên 3 giây mỗi hình) thì chỉ dùng bộ nhẹ. */
const TOO_SLOW = 3000;
const reply = (m: WorkerReply) => (self as unknown as Worker).postMessage(m);
let detector: ObjectDetector | null = null;
let main: ((img: ImageData) => Promise<Found[]>) | null = null;
let avg = 0, count = 0;

ObjectDetector.createFromOptions({ wasmLoaderPath, wasmBinaryPath }, {
  baseOptions: { modelAssetPath, delegate: 'CPU' }, runningMode: 'IMAGE', scoreThreshold: 0.2, maxResults: 5, categoryAllowlist: ['cell phone', 'remote'],
}).then((d) => {
  detector = d; reply({ type: 'ready' });
  // Tên luồng do trang đặt: 'light' nghĩa là lần trước trang sập khi đang nạp bộ chính.
  if (self.name === 'light') return;
  // Không tải được bộ chính thì bộ nhẹ vẫn chạy.
  import('./main-model').then(async (m) => { await m.loadMain(); main = m.detectMain; }).catch((e) => console.warn('[camera] main', e));
}, (e) => reply({ type: 'fail', message: String(e?.message || e) }));

const light = (img: ImageData): Found[] => detector!.detect(img).detections.map((d) => {
  const c = d.categories[0], b = d.boundingBox;
  return { score: rate('backup', c?.categoryName === 'remote' ? 'remote' : 'phone', c?.score ?? 0), box: { x: (b?.originX ?? 0) / img.width, y: (b?.originY ?? 0) / img.height, w: (b?.width ?? 0) / img.width, h: (b?.height ?? 0) / img.height } };
});

self.onmessage = async (ev: MessageEvent<ImageData>) => {
  const img = ev.data;
  try {
    const t = performance.now();
    let found: Found[] | null = null;
    if (main) { try { found = await main(img); } catch (e) { console.warn('[camera] main', e); main = null; } }
    const strong = !!found;
    if (!found) found = light(img);
    let best: Found | null = null;
    for (const f of found) if (!best || f.score > best.score) best = f;
    const ms = performance.now() - t;
    // Hai khung đầu luôn chậm vì đang khởi động, không tính.
    if (strong && ++count > 2) { avg = avg ? avg * 0.8 + ms * 0.2 : ms; if (count >= 8 && avg > TOO_SLOW) main = null; }
    reply({ type: 'result', score: best?.score ?? 0, box: best?.box ?? null, ms, strong });
  } catch (e: any) { reply({ type: 'fail', message: String(e?.message || e) }); }
};

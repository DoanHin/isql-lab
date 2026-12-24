/**
 * Nhận diện điện thoại trong một luồng riêng, ngay trên máy học sinh.
 * Khung hình chỉ nằm trong bộ nhớ: xử lý xong là bỏ, không lưu và không gửi đi đâu.
 */
import { ObjectDetector } from '@mediapipe/tasks-vision';
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.js?url';
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url';
import modelAssetPath from './efficientdet_lite2_int8.tflite?url';

export interface Box { x: number; y: number; w: number; h: number }
export type WorkerReply = { type: 'ready' } | { type: 'fail'; message: string } | { type: 'result'; score: number; box: Box | null; luma: number; ms: number };

const reply = (m: WorkerReply) => (self as unknown as Worker).postMessage(m);
let detector: ObjectDetector | null = null;
const small = new OffscreenCanvas(32, 24);
const g = small.getContext('2d', { willReadFrequently: true })!;

ObjectDetector.createFromOptions({ wasmLoaderPath, wasmBinaryPath }, {
  baseOptions: { modelAssetPath, delegate: 'CPU' }, runningMode: 'IMAGE', scoreThreshold: 0.2, maxResults: 5, categoryAllowlist: ['cell phone'],
}).then((d) => { detector = d; reply({ type: 'ready' }); }, (e) => reply({ type: 'fail', message: String(e?.message || e) }));

self.onmessage = (ev: MessageEvent<ImageBitmap>) => {
  const img = ev.data;
  try {
    const t = performance.now();
    g.drawImage(img, 0, 0, 32, 24);
    const px = g.getImageData(0, 0, 32, 24).data;
    let sum = 0;
    for (let i = 0; i < px.length; i += 4) sum += px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
    let score = 0; let box: Box | null = null;
    for (const d of detector!.detect(img).detections) {
      const s = d.categories[0]?.score ?? 0;
      if (s > score) { score = s; const b = d.boundingBox; box = b ? { x: b.originX / img.width, y: b.originY / img.height, w: b.width / img.width, h: b.height / img.height } : null; }
    }
    reply({ type: 'result', score, box, luma: sum / (px.length / 4), ms: performance.now() - t });
  } catch (e: any) { reply({ type: 'fail', message: String(e?.message || e) }); } finally { img.close(); }
};

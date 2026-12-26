/**
 * Nhận diện điện thoại trong một luồng riêng để không làm giật trang làm bài.
 * Khung hình chỉ nằm trong bộ nhớ của máy học sinh: xử lý xong là bỏ, không lưu và không gửi đi đâu.
 * Bộ nhẹ (EfficientDet) chạy trước cho có ngay; bộ chính (YOLOX-m) tải xong thì thay. Bộ chính lỗi hoặc máy quá yếu thì quay về bộ nhẹ.
 */
import { FaceLandmarker, ObjectDetector } from '@mediapipe/tasks-vision';
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.js?url';
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url';
import faceModel from './face_landmarker.task?url';
import { downAngle } from './decide';
import modelAssetPath from './efficientdet_lite2_int8.tflite?url';
import { rate, type Box, type Found } from './vision';

export type { Box };
export type WorkerReply = { type: 'ready' } | { type: 'fail'; message: string } | { type: 'result'; score: number; box: Box | null; ms: number; strong: boolean; face?: number | null; faceMs: number };

/** Máy quá yếu (trung bình trên 3 giây mỗi hình) thì chỉ dùng bộ nhẹ. */
const TOO_SLOW = 3000;
const reply = (m: WorkerReply) => (self as unknown as Worker).postMessage(m);
let detector: ObjectDetector | null = null;
let face: FaceLandmarker | null = null;
let main: ((img: ImageData) => Promise<Found[]>) | null = null;
let avg = 0, count = 0;

ObjectDetector.createFromOptions({ wasmLoaderPath, wasmBinaryPath }, {
  baseOptions: { modelAssetPath, delegate: 'CPU' }, runningMode: 'IMAGE', scoreThreshold: 0.2, maxResults: 5, categoryAllowlist: ['cell phone', 'remote'],
}).then((d) => {
  detector = d; reply({ type: 'ready' });
  // Hướng mặt: chỉ lấy ra một con số góc cúi, không nhận dạng là ai. Không tải được thì bỏ qua phần này.
  // Thêm ?face để trình duyệt chạy lại tệp nạp (mỗi bộ nhận diện của MediaPipe cần một bản riêng).
  FaceLandmarker.createFromOptions({ wasmLoaderPath: `${wasmLoaderPath}?face`, wasmBinaryPath }, {
    baseOptions: { modelAssetPath: faceModel, delegate: 'CPU' }, runningMode: 'IMAGE', numFaces: 1, outputFacialTransformationMatrixes: true, outputFaceBlendshapes: true,
  }).then((f) => { face = f; }).catch((e) => console.warn('[camera] face', e));
  // Tên luồng do trang đặt: 'light' nghĩa là lần trước trang sập khi đang nạp bộ chính.
  if (self.name === 'light') return;
  // Không tải được bộ chính thì bộ nhẹ vẫn chạy.
  import('./main-model').then(async (m) => { await m.loadMain(); main = m.detectMain; }).catch((e) => console.warn('[camera] main', e));
}, (e) => reply({ type: 'fail', message: String(e?.message || e) }));

const light = (img: ImageData): Found[] => detector!.detect(img).detections.map((d) => {
  const c = d.categories[0], b = d.boundingBox;
  return { score: rate('backup', c?.categoryName === 'remote' ? 'remote' : 'phone', c?.score ?? 0), box: { x: (b?.originX ?? 0) / img.width, y: (b?.originY ?? 0) / img.height, w: (b?.width ?? 0) / img.width, h: (b?.height ?? 0) / img.height } };
});

/** undefined: chưa có bộ nhận diện mặt; null: không thấy mặt; số: góc cúi (độ). */
function headAngle(img: ImageData): number | null | undefined {
  if (!face) return undefined;
  try {
    const r = face.detect(img), m = r.facialTransformationMatrixes?.[0]?.data;
    if (!m) return null;
    const eye = (k: string) => r.faceBlendshapes?.[0]?.categories.find((c) => c.categoryName === k)?.score ?? 0;
    return downAngle(Math.atan2(m[6], m[10]) * 180 / Math.PI, (eye('eyeLookDownLeft') + eye('eyeLookDownRight')) / 2);
  } catch (e) { console.warn('[camera] face', e); face = null; return undefined; }
}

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
    const t2 = performance.now(), angle = headAngle(img);
    reply({ type: 'result', score: best?.score ?? 0, box: best?.box ?? null, ms, strong, face: angle, faceMs: performance.now() - t2 });
  } catch (e: any) { reply({ type: 'fail', message: String(e?.message || e) }); }
};

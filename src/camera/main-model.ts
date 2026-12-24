/**
 * Bộ nhận diện chính: YOLOX-m (Megvii, Apache 2.0). Nhận ra cả điện thoại lộ mặt lưng, ốp có hình hoặc chỉ lộ một phần.
 * Tệp .onnx giữ trọng số dạng int8 để tải nhẹ (25 MB thay vì 100 MB), khi chạy vẫn tính bằng số thực.
 */
import * as ort from 'onnxruntime-web/wasm';
import mjsUrl from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import modelUrl from './yolox_m_w8.onnx?url';
import { YOLO_H, YOLO_W, readYolo, toYoloInput, type Found } from './vision';

let session: ort.InferenceSession | null = null;

export async function loadMain() {
  // Nhiều luồng nhanh gấp 2–3 lần; chừa ít nhất một nhân cho trang làm bài. Trình duyệt không cho thì chạy một luồng.
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)) : 1;
  // Phải nạp tệp .mjs riêng: để các luồng phụ chạy lại tệp đã đóng gói thì thỉnh thoảng làm sập cả trang.
  ort.env.wasm.wasmPaths = { mjs: mjsUrl, wasm: wasmUrl };
  session = await ort.InferenceSession.create(modelUrl, { executionProviders: ['wasm'] });
}

export async function detectMain(img: ImageData): Promise<Found[]> {
  if (!session) return [];
  const { input, scale } = toYoloInput(img);
  const out = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, YOLO_H, YOLO_W]) });
  return readYolo(out[session.outputNames[0]].data as Float32Array, scale, img.width, img.height);
}

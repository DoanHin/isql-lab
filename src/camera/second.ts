/**
 * Bộ nhận diện thứ hai: YOLOX-tiny (Megvii, Apache 2.0). Bù cho EfficientDet khi điện thoại lộ mặt lưng hoặc ốp có hình.
 * Tệp .onnx giữ trọng số dạng int8 để tải nhẹ (5 MB thay vì 20 MB), khi chạy vẫn tính bằng số thực.
 */
import * as ort from 'onnxruntime-web/wasm';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import modelUrl from './yolox_tiny_w8.onnx?url';
import { YOLO_SIZE, readYolo, toYoloInput, type Found } from './vision';

let session: ort.InferenceSession | null = null;

export async function loadSecond() {
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = { wasm: wasmUrl };
  session = await ort.InferenceSession.create(modelUrl, { executionProviders: ['wasm'] });
}

export async function detectSecond(img: ImageData): Promise<Found[]> {
  if (!session) return [];
  const { input, scale } = toYoloInput(img);
  const out = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, YOLO_SIZE, YOLO_SIZE]) });
  return readYolo(out[session.outputNames[0]].data as Float32Array, scale, img.width, img.height);
}

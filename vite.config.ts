import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Hai tiêu đề này (trang thật đặt trong vercel.json) cho phép nhận diện camera chạy nhiều luồng.
  server: { port: 5173, headers: { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'credentialless' }, proxy: { '/api': 'http://localhost:3001' } },
  worker: { format: 'es' }, // bộ nhận diện camera chạy trong module worker
  assetsInclude: ['**/*.tflite', '**/*.onnx', '**/*.task'],
  build: { outDir: 'dist', chunkSizeWarningLimit: 1500 },
});

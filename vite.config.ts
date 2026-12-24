import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:3001' } },
  worker: { format: 'es' }, // bộ nhận diện camera chạy trong module worker
  assetsInclude: ['**/*.tflite', '**/*.onnx'],
  build: { outDir: 'dist', chunkSizeWarningLimit: 1500 },
});

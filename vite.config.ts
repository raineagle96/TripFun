import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` → bản web thường (dist/), dùng relative base để deploy GitHub Pages / Capacitor.
// `npm run build:single` → 1 file HTML duy nhất (dist-single/) để demo nhanh.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [react(), viteSingleFile()] : [react()],
  build: { chunkSizeWarningLimit: 800, outDir: mode === 'single' ? 'dist-single' : 'dist' },
}));

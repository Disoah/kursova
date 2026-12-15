import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// У режимі розробки запити /api перенаправляються на Express-сервер (порт 3000).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000'
    }
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});

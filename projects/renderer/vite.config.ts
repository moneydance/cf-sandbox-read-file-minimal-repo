import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 8000,
    open: false,
    host: '0.0.0.0',
    hmr: false,
    watch: {
      usePolling: false,
    },
    warmup: {
      clientFiles: ['./src/main.tsx'],
    },
  },
  build: {
    outDir: 'dist',
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react/jsx-runtime'],
  },
  cacheDir: './.vite',
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
});

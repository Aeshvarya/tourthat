import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    target: 'esnext',
    outDir: 'dist',
  },
  server: {
    port: 3000,
  },
  optimizeDeps: {
    include: ['@mkkellogg/gaussian-splats-3d'],
  },
});

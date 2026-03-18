import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
  },
  build: {
    rollupOptions: {
      input: {
        main:  path.resolve(__dirname, 'index.html'),
        legal: path.resolve(__dirname, 'legal.html'),
        care:  path.resolve(__dirname, 'care.html'),
      },
    },
  },
});

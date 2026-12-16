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
    assetsDir: 'Assets',
    rollupOptions: {
      input: {
        main:    path.resolve(__dirname, 'index.html'),
        legal:   path.resolve(__dirname, 'legal.html'),
        care:    path.resolve(__dirname, 'care.html'),
        journal: path.resolve(__dirname, 'journal/index.html'),
        post1:   path.resolve(__dirname, 'journal/authentic-paithani.html'),
        post2:   path.resolve(__dirname, 'journal/paithani-vs-banarasi.html'),
        post3:   path.resolve(__dirname, 'journal/buying-paithani-nashik.html'),
        post4:   path.resolve(__dirname, 'journal/wedding-paithani.html'),
        post5:   path.resolve(__dirname, 'journal/paithani-motifs.html'),
        post6:   path.resolve(__dirname, 'journal/gifting-paithani.html'),
      },
    },
  },
});

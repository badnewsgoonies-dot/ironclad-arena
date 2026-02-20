import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@shared': resolve(__dirname, 'src/shared'),
      '@logic': resolve(__dirname, 'src/logic'),
      '@render': resolve(__dirname, 'src/render'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});

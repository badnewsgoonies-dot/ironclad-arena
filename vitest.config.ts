import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@shared': resolve(__dirname, 'src/shared'),
      '@logic': resolve(__dirname, 'src/logic'),
      '@render': resolve(__dirname, 'src/render'),
    },
  },
  test: {
    environment: 'node',
    include: ['src/__tests__/**/*.test.ts'],
    exclude: ['node_modules/**'],
    testTimeout: 10000,
  },
});

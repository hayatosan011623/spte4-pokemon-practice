import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/game/**/*.ts'],
      // scenes・ui はブラウザ依存のため除外。types は interface 宣言のみ（実行コードなし）のため除外
      exclude: ['src/game/scenes/**', 'src/game/ui/**', 'src/game/types/**'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
});

import { defineConfig } from 'vitest/config';
export default defineConfig({
  base: './',
  build: { rollupOptions: { input: { main: 'index.html', preview: 'preview.html' } } },
  test: { include: ['tests/**/*.test.js'] },
});

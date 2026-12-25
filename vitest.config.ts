import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    // Node 25+ defines its own `localStorage` global, which stops Vitest 4 from
    // exposing jsdom's, so `window.localStorage` is undefined in tests.
    // https://github.com/vitest-dev/vitest/issues/10867
    execArgv: ['--no-experimental-webstorage'],
    setupFiles: ['./src/setupTests.ts'],
    globals: true,
    passWithNoTests: true,
    exclude: [...configDefaults.exclude, 'tests/**'],
  },
});

import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  server: {
    port: 3001,
    open: true
  },
  build: {
    outDir: 'dist'
  },
  publicDir: 'public',
  resolve: {
    alias: {
      '@idle-rpg/core': resolve(__dirname, '../core/src'),
    }
  }
});
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import pkg from './package.json';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, host: '127.0.0.1' },
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: {
    // 可用 CINEE_OUT_DIR 把产物输出到项目工作区（如 Scenarios 目录），默认 dist
    outDir: process.env.CINEE_OUT_DIR || 'dist',
    emptyOutDir: true,
  },
});
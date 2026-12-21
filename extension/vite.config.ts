import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist', emptyOutDir: true, target: 'es2022',
    rollupOptions: {
      input: {
        sidepanel: resolve(__dirname, 'sidepanel.html'),
        report: resolve(__dirname, 'report.html'),
        analysis: resolve(__dirname, 'analysis.html'),
        background: resolve(__dirname, 'src/background.ts'),
      },
      output: { entryFileNames: (c) => (c.name === 'background' ? 'background.js' : 'assets/[name]-[hash].js') },
    },
  },
  test: { include: ['tests/**/*.test.{ts,tsx}'] },
});

import { geminiChatPlugin } from './server/geminiChatPlugin.ts';
import { CROSS_ORIGIN_ISOLATION_HEADERS } from './server/isolationHeaders.ts';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss(), geminiChatPlugin()],
  optimizeDeps: {
    exclude: ['@webcontainer/api'],
  },
  server: {
    headers: { ...CROSS_ORIGIN_ISOLATION_HEADERS },
  },
  preview: {
    headers: { ...CROSS_ORIGIN_ISOLATION_HEADERS },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/matchMedia.ts', './src/test/setup.ts'],
    css: true,
  },
});

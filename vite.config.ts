import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  const hasSingleQuote = process.cwd().includes("'");
  if (hasSingleQuote) {
    console.warn("\n⚠️  [TutorFlow] Warning: Thư mục chứa dấu nháy đơn ('). Đã tự động tắt VitePWA để tránh lỗi build của Workbox.\n");
  }

  return {
    plugins: [
      react(), 
      tailwindcss(),
      VitePWA({
        disable: hasSingleQuote,
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg'],
        workbox: {
          inlineWorkboxRuntime: true,
          maximumFileSizeToCacheInBytes: 4000000,
        },
        manifest: {
          name: 'TutorFlow',
          short_name: 'TutorFlow',
          description: 'A professional management tool for modern tutors.',
          theme_color: '#ffffff',
          background_color: '#ffffff',
          display: 'standalone',
          icons: [
            {
              src: 'icon.svg',
              sizes: '192x192',
              type: 'image/svg+xml'
            },
            {
              src: 'icon.svg',
              sizes: '512x512',
              type: 'image/svg+xml',
              purpose: 'any maskable'
            }
          ]
        }
      })
    ],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || ''),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});

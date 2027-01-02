import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { CURRENT_APP_VERSION } from './src/appVersion';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  const hasSingleQuote = process.cwd().includes("'");
  if (hasSingleQuote) {
    console.warn("\n⚠️  [TutorFlow] Warning: Thư mục chứa dấu nháy đơn ('). Đã tự động tắt VitePWA để tránh lỗi build của Workbox.\n");
  }

  return {
    plugins: [
      react(),
      {
        name: 'deployment-version',
        generateBundle() {
          this.emitFile({
            type: 'asset',
            fileName: 'version.json',
            source: JSON.stringify({ version: CURRENT_APP_VERSION }),
          });
        },
      },
      tailwindcss(),
      VitePWA({
        disable: hasSingleQuote,
        registerType: 'autoUpdate',
        includeAssets: ['images/learner-avatars-v1.webp', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'favicon.png', 'favicon-32x32.png', 'icon.svg'],
        workbox: {
          // An older app must be able to discover a newer deployment.
          globIgnores: ['**/version.json'],
          // Serve a fresh shell on portal entry. A saved shortcut can also open
          // at /. Never cache individual student URLs or their query strings.
          directoryIndex: null,
          navigateFallback: null,
          runtimeCaching: [{
            urlPattern: ({ request, sameOrigin, url }) =>
              sameOrigin && request.mode === 'navigate' && !url.pathname.startsWith('/api/'),
            handler: 'NetworkOnly',
            options: { precacheFallback: { fallbackURL: '/index.html' } },
          }],
          inlineWorkboxRuntime: true,
          maximumFileSizeToCacheInBytes: 4000000,
        },
        manifest: {
          name: 'TutorFlow',
          short_name: 'TutorFlow',
          description: 'A professional management tool for modern tutors.',
          theme_color: '#1e1b4b',
          background_color: '#0f172a',
          display: 'standalone',
          icons: [
            {
              src: '/icon-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: '/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: '/icon-maskable.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable'
            },
            {
              src: '/apple-touch-icon.png',
              sizes: '180x180',
              type: 'image/png'
            },
            {
              src: '/icon.svg',
              sizes: '512x512',
              type: 'image/svg+xml'
            }
          ]
        }
      })
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      chunkSizeWarningLimit: 1500,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('firebase')) {
                return 'vendor-firebase';
              }
              if (id.includes('motion') || id.includes('framer-motion')) {
                return 'vendor-motion';
              }
              if (id.includes('lucide-react')) {
                return 'vendor-lucide';
              }
              if (id.includes('xlsx')) {
                return 'vendor-xlsx';
              }
              if (id.includes('html2canvas') || id.includes('canvas-confetti')) {
                return 'vendor-canvas';
              }
              if (id.includes('recharts')) {
                return 'vendor-charts';
              }
              if (id.includes('jspdf')) {
                return 'vendor-pdf';
              }
              return 'vendor-common';
            }
          }
        }
      }
    },
    server: {
      host: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      proxy: {
        '/api': {
          target: `http://127.0.0.1:${process.env.PORT || 3000}`,
          changeOrigin: true,
        },
      },
    },
    preview: {
      host: true,
      port: Number(process.env.PREVIEW_PORT) || 4173,
      proxy: {
        '/api': {
          target: `http://127.0.0.1:${process.env.PORT || 3000}`,
          changeOrigin: true,
        },
      },
    },
  };
});

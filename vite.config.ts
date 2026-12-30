import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        // Stable vendor files stay cached across deploys, so a release only re-downloads app code.
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return undefined;
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return 'vendor-react';
          if (/[\\/]node_modules[\\/](react-router|react-router-dom)[\\/]/.test(id)) return 'vendor-router';
          if (/[\\/]node_modules[\\/]@supabase[\\/]/.test(id)) return 'vendor-supabase';
          return undefined;
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      strategies: 'generateSW',
      manifestFilename: 'manifest.webmanifest',
      includeAssets: ['favicon.ico', 'favicon.png', 'favicon-96.png', 'push-sw.js', 'apple-touch-icon.png', 'ssf-logo.png'],
      manifest: {
        name: 'SSF Unit Hub',
        short_name: 'SSF Unit Hub',
        description: 'Kerala unit dashboards for SSF: programs, circulars, calendar and leaderboard.',
        id: '/',
        start_url: '/?source=pwa',
        scope: '/',
        display: 'standalone',
        theme_color: '#FFFFFF',
        background_color: '#FFFFFF',
        categories: ['social', 'productivity', 'education'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        importScripts: ['/push-sw.js'],
        globPatterns: ['**/*.{js,css,html,woff2,png,ico,svg,webmanifest}'],
        globIgnores: ['**/ssf-logo.jpg', '**/jsQR-*.js'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        // clientsClaim stays off: the new worker takes over only after the user accepts the
        // update (SKIP_WAITING message), see src/lib/pwa.ts.
        clientsClaim: false,
        skipWaiting: false,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/auth\//, /^\/sw\.js$/, /^\/manifest\.webmanifest$/, /^\/workbox-.*\.js$/, /\/[^/?]+\.[^/]+$/],
        // NEVER add routes for Supabase (*.supabase.co), /api/, auth endpoints or non-GET requests.
        // Only the static font and image routes below are intercepted; everything else goes to the network.
        runtimeCaching: [
          {
            // The QR decoder is only needed on the check-in screen. Fetch it then, keep it after.
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/assets\/jsQR-[^/]+\.js$/.test(url.pathname),
            handler: 'CacheFirst',
            method: 'GET',
            options: { cacheName: 'lazy-vendor', expiration: { maxEntries: 4, maxAgeSeconds: 60 * 60 * 24 * 90 } },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
            handler: 'CacheFirst',
            method: 'GET',
            options: { cacheName: 'google-fonts-css', expiration: { maxEntries: 8, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [0, 200] } },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            method: 'GET',
            options: { cacheName: 'google-fonts-files', expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [0, 200] } },
          },
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/fonts/'),
            handler: 'CacheFirst',
            method: 'GET',
            options: { cacheName: 'local-fonts', expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /\.(?:png|jpg|jpeg|webp|svg|gif)$/i.test(url.pathname),
            handler: 'CacheFirst',
            method: 'GET',
            options: { cacheName: 'images', expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
        ],
      },
    }),
  ],
})

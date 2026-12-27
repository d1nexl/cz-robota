import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import sitemapPlugin from './vite-plugin-sitemap.js';
import preloadPlugin from './vite-plugin-preload.js';
import apiPlugin from './vite-plugin-api.js';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'Robota-CZ',
        short_name: 'Robota-CZ',
        description: 'Вакансії для українців у Чехії',
        theme_color: '#1d9e75',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
      // Адмінку потрібно лише команді, а координати міст лише для «Поруч зі мною»:
      // не зберігаємо їх на телефонах усіх відвідувачів
      workbox: { globIgnores: ['**/AdminPanel-*', '**/places-*'] },
    }),
    sitemapPlugin(),
    apiPlugin(),
    preloadPlugin(),
  ],
  // Службові записи в консоль потрібні лише під час розробки
  esbuild: { pure: ['console.log', 'console.debug'] },
  build: {
    rollupOptions: {
      output: {
        // Бібліотеки змінюються рідко, тож після оновлення сайту браузер бере їх із памʼяті
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom', 'react-helmet-async'],
          supabase: ['@supabase/supabase-js'],
          motion: ['framer-motion'],
        },
      },
    },
  },
});

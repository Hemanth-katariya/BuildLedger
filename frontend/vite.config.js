import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      workbox: {
        // App-shell caching only — API calls are handled by the app's own
        // offline queue (frontend/src/utils/offlineQueue.js), not the SW cache.
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,png,svg,woff,woff2}'],
      },
      manifest: {
        name: 'BuildLedger — Construction Expense Tracker',
        short_name: 'BuildLedger',
        description: 'Track construction expenses, budgets, and documents on the go.',
        theme_color: '#c8793a',
        background_color: '#0f172a',
        display: 'standalone',
        start_url: '/projects',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
})

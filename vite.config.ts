import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Caminhos relativos: funciona em utilizador.github.io/<qualquer-nome>/
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['apple-touch-icon.png', 'icone.svg'],
      manifest: {
        name: 'Life Planner',
        short_name: 'Life Planner',
        description: 'Planeador, saúde, finanças e viagens num só sítio.',
        lang: 'pt-PT',
        display: 'standalone',
        display_override: ['window-controls-overlay'],
        start_url: './',
        scope: './',
        background_color: '#f5efdf',
        theme_color: '#f5efdf',
        icons: [
          { src: 'folha-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'folha-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'folha-recorte-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,json,woff2}'],
        maximumFileSizeToCacheInBytes: 4_000_000,
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'], environment: 'node', setupFiles: ['fake-indexeddb/auto'] },
})

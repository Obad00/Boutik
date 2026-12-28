import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { checkApiUrl } from './config/apiUrl.ts'
import { APP_DESCRIPTION, APP_NAME, APP_TAGLINE, APP_TITLE } from './src/lib/constants.ts'

// Remplace les %APP_…% de index.html par les constantes de l'app.
const brandHtml = {
  name: 'brand-html',
  transformIndexHtml: (html: string) =>
    html
      .replaceAll('%APP_NAME%', APP_NAME)
      .replaceAll('%APP_TAGLINE%', APP_TAGLINE)
      .replaceAll('%APP_TITLE%', APP_TITLE)
      .replaceAll('%APP_DESCRIPTION%', APP_DESCRIPTION),
}

// https://vite.dev/config/
export default defineConfig(({ command, mode, isPreview }) => {
  if (!isPreview) checkApiUrl(loadEnv(mode, process.cwd()).VITE_API_URL, { command, mode })

  return {
    plugins: [
      react(),
      brandHtml,
      VitePWA({
        registerType: 'autoUpdate',
        // Même adresse et mêmes start_url/scope qu'avant : les apps déjà installées restent reconnues.
        manifestFilename: 'manifest.json',
        manifest: {
          name: APP_TITLE,
          short_name: APP_NAME,
          description: APP_DESCRIPTION,
          start_url: '/',
          scope: '/',
          display: 'standalone',
          orientation: 'any',
          background_color: '#F5F7F6',
          theme_color: '#0E5A3C',
          lang: 'fr',
          icons: [
            { src: '/icons/etal-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/icons/etal-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: '/icons/etal-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
            { src: '/icons/etal-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            { src: '/icons/etal-monochrome.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'monochrome' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,png,svg,ico}', '**/inter-latin-wght-*.woff2'],
          navigateFallback: '/index.html',
        },
        devOptions: {
          enabled: false,
        },
      }),
    ],
  }
})

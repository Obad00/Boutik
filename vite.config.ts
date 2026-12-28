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
        includeAssets: ['icons/boutik-icon-512.svg', 'icons/boutik-icon-maskable-512.svg', 'icons/boutik-icon-monochrome.svg'],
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
          background_color: '#F2F4F8',
          theme_color: '#1B2A4A',
          lang: 'fr',
          icons: [
            { src: '/icons/boutik-icon-512.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
            { src: '/icons/boutik-icon-maskable-512.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
            { src: '/icons/boutik-icon-monochrome.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'monochrome' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,png,svg,ico}'],
          navigateFallback: '/index.html',
        },
        devOptions: {
          enabled: false,
        },
      }),
    ],
  }
})

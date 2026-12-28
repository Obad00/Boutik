import { defineConfig } from 'vitest/config'

// Séparé de vite.config.ts : les tests n'ont besoin ni de la PWA ni de VITE_API_URL.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['{src,config}/**/*.test.ts'],
  },
})

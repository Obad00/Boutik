interface Context {
  command: 'build' | 'serve'
  mode: string
}

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]']

/**
 * Arrête `npm run dev` ou `npm run build` si VITE_API_URL manque ou ne convient pas :
 * l'app n'a volontairement aucune adresse par défaut. Les messages ne citent pas
 * l'adresse refusée, pour ne pas la laisser dans les journaux de build.
 */
export function checkApiUrl(value: string | undefined, { command, mode }: Context): void {
  const where =
    command === 'build'
      ? 'Ajoute-la dans Vercel (Settings → Environment Variables), ou devant la commande en local.'
      : 'Copie .env.example vers .env.development.local, puis relance npm run dev.'

  if (!value?.trim()) throw new Error(`VITE_API_URL manque. ${where}`)

  const url = URL.canParse(value) ? new URL(value) : null
  if (!url || !['http:', 'https:'].includes(url.protocol)) {
    throw new Error(`VITE_API_URL doit commencer par http:// ou https://. ${where}`)
  }

  if (command === 'build' && mode === 'production' && (url.protocol !== 'https:' || LOCAL_HOSTS.includes(url.hostname))) {
    throw new Error(`VITE_API_URL : un build de production exige une adresse https, jamais localhost. ${where}`)
  }
}

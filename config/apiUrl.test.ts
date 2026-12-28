import { describe, expect, it } from 'vitest'
import { checkApiUrl } from './apiUrl.ts'

const build = { command: 'build', mode: 'production' } as const
const dev = { command: 'serve', mode: 'development' } as const

describe('checkApiUrl', () => {
  it.each([undefined, '', '   '])('refuse une variable absente ou vide (%j), en dev comme au build', (url) => {
    expect(() => checkApiUrl(url, dev)).toThrow(/VITE_API_URL.*\.env\.development\.local/s)
    expect(() => checkApiUrl(url, build)).toThrow(/VITE_API_URL.*Vercel/s)
  })

  it('refuse une adresse invalide', () => {
    expect(() => checkApiUrl('localhost:8000/api', dev)).toThrow(/http/)
    expect(() => checkApiUrl('n importe quoi', build)).toThrow(/http/)
  })

  it.each(['http://localhost:8000/api', 'https://127.0.0.1/api', 'http://api.example.com/api'])(
    'refuse %s pour un build de production',
    (url) => {
      expect(() => checkApiUrl(url, build)).toThrow(/production/)
    },
  )

  it('accepte localhost en développement et une adresse https au build', () => {
    expect(() => checkApiUrl('http://localhost:8000/api', dev)).not.toThrow()
    expect(() => checkApiUrl('https://api.example.com/api', build)).not.toThrow()
  })

  it("n'affiche jamais l'adresse refusée", () => {
    expect(() => checkApiUrl('http://secret.example.com/api', build)).toThrow(/^(?!.*secret)/s)
  })
})

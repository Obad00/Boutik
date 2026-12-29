import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const fetchMock = vi.fn(async () => new Response('[]', { status: 200 }))

beforeEach(() => {
  vi.resetModules()
  vi.stubGlobal('fetch', fetchMock)
  for (const kind of ['localStorage', 'sessionStorage']) {
    vi.stubGlobal(kind, { getItem: () => null, setItem: () => {}, removeItem: () => {} })
  }
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  fetchMock.mockClear()
})

describe('apiFetch', () => {
  it("n'appelle aucune adresse par défaut quand VITE_API_URL manque", async () => {
    vi.stubEnv('VITE_API_URL', undefined)
    const { apiFetch } = await import('./http')

    await expect(apiFetch('/products')).rejects.toThrow('VITE_API_URL')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("utilise l'adresse configurée", async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:8000/api')
    const { apiFetch } = await import('./http')

    await apiFetch('/products')
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:8000/api/products', expect.anything())
  })

  it('abandonne une demande sans réponse après 20 secondes', async () => {
    vi.useFakeTimers()
    vi.stubEnv('VITE_API_URL', 'http://localhost:8000/api')
    vi.stubGlobal('fetch', (_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal!.addEventListener('abort', () => reject(new Error('coupé')))
    }))
    const { apiFetch } = await import('./http')

    const result = expect(apiFetch('/orders')).rejects.toThrow('coupé')
    await vi.advanceTimersByTimeAsync(20_000)
    await result
    vi.useRealTimers()
  })
})

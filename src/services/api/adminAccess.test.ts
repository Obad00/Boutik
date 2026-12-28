import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Call = { url: string; method: string; headers: Record<string, string>; body: unknown }

let calls: Call[]
let answers: Array<[number, unknown]>
const events: string[] = []

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
}

/** Laisse les requêtes en cours se terminer. */
const settle = () => new Promise((r) => setTimeout(r, 0))
const pinRequired: [number, unknown] = [403, { error: 'Entre le code PIN pour continuer.', code: 'admin_required' }]

async function load() {
  const { useAdminAccessStore } = await import('../../store/adminAccessStore')
  const { categoriesService, authService, settingsService, superadminAuthService } = await import('../client')
  return { admin: useAdminAccessStore, categoriesService, authService, settingsService, superadminAuthService }
}

beforeEach(() => {
  vi.resetModules()
  calls = []
  answers = []
  events.length = 0
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000/api')
  vi.stubGlobal('sessionStorage', memoryStorage())
  vi.stubGlobal('localStorage', memoryStorage())
  vi.stubGlobal('window', { dispatchEvent: (e: Event) => events.push(e.type) })
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    calls.push({
      url: url.replace('http://localhost:8000/api', ''),
      method: init.method ?? 'GET',
      headers: init.headers as Record<string, string>,
      body: init.body ? JSON.parse(init.body as string) : undefined,
    })
    const [status, body] = answers.shift() ?? [200, { ok: true }]
    return new Response(JSON.stringify(body), { status })
  })
  sessionStorage.setItem('boutik_token', 'jeton-fictif')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('accès admin expiré pendant une saisie', () => {
  it('redemande le PIN, puis renvoie la même saisie sans que le formulaire le sache', async () => {
    const { admin, categoriesService } = await load()
    await admin.getState().open('1234')
    answers = [pinRequired, [200, { ok: true }], [201, { id: 'c1', name: 'Boissons' }]]

    const saving = categoriesService.create('shop', 'Boissons')
    await settle()
    expect(admin.getState().status).toBe('expired')

    await admin.getState().open('1234')
    expect(await saving).toMatchObject({ name: 'Boissons' })
    expect(admin.getState().status).toBe('open')
    const sent = calls.filter((c) => c.url === '/categories')
    expect(sent.map((c) => c.body)).toEqual([{ name: 'Boissons' }, { name: 'Boissons' }])
  })

  it("abandonne l'enregistrement si le boutiquier quitte l'espace admin", async () => {
    const { admin, categoriesService } = await load()
    await admin.getState().open('1234')
    answers = [pinRequired]
    const saving = categoriesService.create('shop', 'Boissons')
    await settle()
    admin.getState().leave()

    await expect(saving).rejects.toThrow('Entre le code PIN pour continuer.')
    expect(calls.filter((c) => c.url === '/categories')).toHaveLength(1)
  })

  it('ne redemande pas sans fin si le serveur refuse encore', async () => {
    const { admin, categoriesService } = await load()
    await admin.getState().open('1234')
    answers = [pinRequired, [200, { ok: true }], pinRequired]
    const saving = categoriesService.create('shop', 'Boissons')
    await settle()
    await admin.getState().open('1234')

    await expect(saving).rejects.toThrow('Entre le code PIN')
  })

  it("n'attend pas de PIN hors de l'espace admin", async () => {
    const { categoriesService } = await load()
    answers = [pinRequired]
    await expect(categoriesService.create('shop', 'x')).rejects.toThrow('Entre le code PIN')
  })
})

describe('PIN', () => {
  it('un PIN faux affiche le message du serveur et ne déconnecte pas', async () => {
    const { admin } = await load()
    answers = [[403, { error: 'Code PIN incorrect.', code: 'pin_incorrect' }]]
    await expect(admin.getState().open('0000')).rejects.toThrow('Code PIN incorrect.')
    expect(admin.getState().status).toBe('closed')
    expect(events).toEqual([])
  })

  it("quitter l'espace admin ferme aussi l'accès sur le serveur", async () => {
    const { admin } = await load()
    await admin.getState().open('1234')
    admin.getState().leave()
    await settle()
    expect(calls.at(-1)).toMatchObject({ url: '/auth/admin-access', method: 'DELETE' })
    expect(admin.getState().status).toBe('closed')
  })

  it("garde le jeton d'appareil, y compris après un changement de PIN", async () => {
    const { admin, settingsService } = await load()
    answers = [[200, { ok: true, device_token: 'appareil-1' }], [200, { shop_name: 'Test', device_token: 'appareil-2' }]]
    await admin.getState().open('1234')
    const saved = await settingsService.update('shop', { admin_pin: '2580', current_admin_pin: '1234' })
    expect(calls.at(-1)?.headers['X-Device-Token']).toBe('appareil-1')
    expect(saved).toEqual({ shop_name: 'Test' })

    await admin.getState().open('2580')
    expect(calls.at(-1)?.headers['X-Device-Token']).toBe('appareil-2')
  })
})

describe('connexion et déconnexion', () => {
  it("garde le jeton d'appareil après la déconnexion et ferme la session sur le serveur", async () => {
    const { authService } = await load()
    answers = [[200, { token: 't1', device_tokens: { code: 'appareil' }, shop: { id: 's' }, owner: {} }]]
    await authService.loginWithShopCode('SANDAGA')
    authService.logout()
    await settle()
    expect(calls.at(-1)).toMatchObject({ url: '/auth/logout', headers: { Authorization: 'Bearer t1' } })
    expect(localStorage.getItem('boutik_token')).toBeNull()
    expect(sessionStorage.getItem('boutik_token')).toBeNull()

    await authService.loginWithShopCode('SANDAGA')
    expect(calls.at(-1)?.headers).toMatchObject({ 'X-Device-Token': 'appareil', 'X-App-Version': expect.stringMatching(/^[0-9.]+$/) })
  })

  it('une déconnexion refusée par le serveur ne relance pas une déconnexion', async () => {
    const { authService } = await load()
    answers = [[401, { error: 'Authentification requise' }]]
    authService.logout()
    await settle()
    expect(events).toEqual([])
  })

  it('affiche « Trop d\'essais » au lieu de « code invalide »', async () => {
    const { authService, superadminAuthService } = await load()
    const refused: [number, unknown] = [429, { error: "Trop d'essais. Réessaie dans 10 minutes.", code: 'too_many_attempts' }]
    answers = [refused, refused, [401, { error: 'x' }]]
    await expect(authService.loginWithShopCode('X')).rejects.toThrow('Réessaie dans 10 minutes')
    await expect(superadminAuthService.login('a@example.com', 'x')).rejects.toThrow('Réessaie dans 10 minutes')
    expect(await authService.loginWithShopCode('X')).toBeNull()
  })
})

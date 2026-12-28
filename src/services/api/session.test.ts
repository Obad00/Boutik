import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Call = { url: string; headers: Record<string, string>; body: unknown }

let calls: Call[]
let answers: Array<[number, unknown] | 'réseau coupé'>
let onEvent: () => void

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
}

const session = (id: string, extra = {}) => ({ token: `jeton-${id}`, shop: { id, name: id }, owner: {}, ...extra })
const line = { id: 'p1', name: 'Riz', price_sell: 450, unit: 'kg', stock_quantity: 10 }

async function load() {
  const { useAuthStore } = await import('../../store/authStore')
  const { useCartStore } = await import('../../store/cartStore')
  const { useOrdersStore } = await import('../../store/ordersStore')
  onEvent = () => useAuthStore.getState().disconnected()
  const { productsService, authService } = await import('../client')
  return { auth: useAuthStore, cart: useCartStore, orders: useOrdersStore, productsService, authService }
}

beforeEach(() => {
  vi.resetModules()
  calls = []
  answers = []
  onEvent = () => {}
  vi.stubEnv('VITE_API_URL', 'http://localhost:8000/api')
  vi.stubGlobal('sessionStorage', memoryStorage())
  vi.stubGlobal('localStorage', memoryStorage())
  vi.stubGlobal('window', { dispatchEvent: () => onEvent() })
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    calls.push({
      url: url.replace('http://localhost:8000/api', ''),
      headers: init.headers as Record<string, string>,
      body: init.body ? JSON.parse(init.body as string) : undefined,
    })
    const answer = answers.shift() ?? [200, []]
    if (answer === 'réseau coupé') throw new TypeError('Failed to fetch')
    return new Response(JSON.stringify(answer[1]), { status: answer[0] })
  })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('téléphone toujours connecté', () => {
  it("garde la session quand l'app est fermée puis rouverte", async () => {
    const { auth } = await load()
    answers = [[200, session('s1', { activated: true })]]
    expect(await auth.getState().login('S1')).toBe('ok')

    vi.stubGlobal('sessionStorage', memoryStorage()) // Fermer l'app vide sessionStorage.
    vi.resetModules()
    const reopened = await load()
    reopened.auth.getState().init()
    expect(reopened.auth.getState().session).toMatchObject({ shop: { id: 's1' }, activated: true })
  })

  it("reprend sans déconnexion la session d'une version d'avant", async () => {
    sessionStorage.setItem('boutik_token', 'ancien-jeton')
    sessionStorage.setItem('boutik_session', JSON.stringify({ shop: { id: 's1' }, owner: {} }))
    const { auth, productsService } = await load()
    auth.getState().init()
    await productsService.list('s1')

    expect(auth.getState().session?.shop.id).toBe('s1')
    expect(calls[0].headers.Authorization).toBe('Bearer ancien-jeton')
    expect(localStorage.getItem('boutik_token')).toBe('ancien-jeton')
    expect(sessionStorage.getItem('boutik_token')).toBeNull()
  })

  it("marche encore si le navigateur bloque localStorage", async () => {
    vi.stubGlobal('localStorage', { getItem: () => null, removeItem: () => {}, setItem: () => { throw new Error('bloqué') } })
    const { auth } = await load()
    answers = [[200, session('s1')]]
    expect(await auth.getState().login('S1')).toBe('ok')
    expect(sessionStorage.getItem('boutik_token')).toBe('jeton-s1')
  })

  it('le superadmin reste dans sessionStorage', async () => {
    const { setToken } = await import('./http')
    setToken('superadmin', 'x')
    expect(localStorage.getItem('boutik_superadmin_token')).toBeNull()
    expect(sessionStorage.getItem('boutik_superadmin_token')).toBe('x')
  })
})

describe('connexion avec le code secret', () => {
  it("demande le secret, puis l'activation si la date est passée", async () => {
    const { auth } = await load()
    answers = [[401, { error: 'Entre ton code secret.', code: 'secret_required' }]]
    expect(await auth.getState().login('S1')).toBe('secret')
    expect(auth.getState().error).toBeNull()

    answers = [[401, { error: 'Code secret incorrect.', code: 'secret_incorrect' }]]
    expect(await auth.getState().login('S1', '111112')).toBe('failed')
    expect(auth.getState().error).toBe('Code secret incorrect.')

    answers = [[401, { error: 'Active ta boutique', code: 'activation_required' }]]
    expect(await auth.getState().login('S1')).toBe('activation')
  })

  it("envoie les deux jetons d'appareil, et jamais le secret sur le téléphone", async () => {
    const { auth } = await load()
    answers = [[200, session('s1', { activated: true, device_tokens: { code: 'app-code', secret: 'app-secret' } })]]
    await auth.getState().login('S1', '582914')
    await auth.getState().login('S1', '582914')
    expect(calls[1].headers['X-Device-Token']).toBe('app-code,app-secret')
    expect(JSON.stringify([localStorage.getItem('boutik_session'), localStorage.getItem('boutik_token')])).not.toContain('582914')
  })
})

describe('téléphone déconnecté à distance', () => {
  it('explique, garde le panier et le rend à la même boutique seulement', async () => {
    const { auth, cart, productsService } = await load()
    answers = [[200, session('s1')]]
    await auth.getState().login('S1')
    cart.getState().addProduct(line as never)
    answers = [[401, { error: 'Authentification requise' }]]
    await expect(productsService.list('s1')).rejects.toThrow()
    expect(auth.getState()).toMatchObject({ session: null, notice: 'Ce téléphone a été déconnecté. Reconnecte-toi.' })

    answers = [[200, session('s1')]]
    await auth.getState().login('S1')
    expect(cart.getState().lines).toHaveLength(1)
    expect(auth.getState().notice).toBeNull()

    answers = [[200, session('s2')]]
    await auth.getState().login('S2')
    expect(cart.getState().lines).toHaveLength(0)
  })

  it("une réponse tardive de l'ancienne session ne ferme pas la nouvelle", async () => {
    const { auth, productsService, authService } = await load()
    answers = [[200, session('s1')]]
    await auth.getState().login('S1')
    let late: (r: Response) => void = () => {}
    const realFetch = globalThis.fetch
    vi.stubGlobal('fetch', () => new Promise((r) => (late = r)))
    const slow = productsService.list('s1')
    vi.stubGlobal('fetch', realFetch)
    answers = [[201, { ...session('s1', { activated: true }), token: 'nouveau' }]]
    await auth.getState().activate({ shop_code: 'S1', activation_code: 'x', secret: '582914', pin: '7306' })
    late(new Response('{"error":"x"}', { status: 401 }))
    await expect(slow).rejects.toThrow()
    expect(auth.getState().session).not.toBeNull()
    expect(authService.getSession()?.activated).toBe(true)
  })

  it("une vente enregistrée reste réussie même si l'actualisation échoue", async () => {
    const { auth, orders } = await load()
    answers = [[200, session('s1')]]
    await auth.getState().login('S1')
    for (const refresh of [[401, { error: 'x' }], 'réseau coupé'] as typeof answers) {
      answers = [[201, { id: 'o1' }], refresh]
      await expect(orders.getState().createOrder('s1', { items: [], total: 0, payment_mode: 'cash' })).resolves.toEqual({ id: 'o1' })
    }
    expect(orders.getState().isLoading).toBe(false)
  })
})

describe('activation', () => {
  it("un refus garde l'ancienne session intacte", async () => {
    const { auth } = await load()
    answers = [[200, session('s1')]]
    await auth.getState().login('S1')
    answers = [[422, { error: "Code boutique ou code d'activation incorrect.", code: 'activation_incorrect' }]]
    await expect(auth.getState().activate({ shop_code: 'S1', activation_code: 'x', secret: '582914', pin: '7306' })).rejects.toThrow('incorrect')
    expect(auth.getState().session?.shop.id).toBe('s1')
    expect(localStorage.getItem('boutik_token')).toBe('jeton-s1')
  })
})

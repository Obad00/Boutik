// Client HTTP partagé par tous les services api/*.ts.
// Gère l'URL de base, le token Bearer (par guard), et la mise en forme des erreurs
// pour que les stores existants (qui font déjà try/catch autour des appels aux
// services) continuent de fonctionner sans changement.

import { ServiceError } from '../errors';
import { requestAdminAccess } from '../adminAccess';
import { getDeviceToken, type DeviceKind } from '../deviceToken';
import { phoneStorage } from '../phoneStorage';
import { APP_VERSION } from '../../lib/constants';

// Aucune adresse par défaut : vite.config.ts arrête déjà le dev et le build si elle manque.
const API_URL = import.meta.env.VITE_API_URL as string | undefined;

export type AuthScope = 'shop' | 'superadmin' | 'none';

const TOKEN_KEYS: Record<Exclude<AuthScope, 'none'>, string> = {
  shop: 'boutik_token',
  superadmin: 'boutik_superadmin_token',
};

/** La boutique reste connectée ; le superadmin, lui, est déconnecté à la fermeture de l'onglet. */
const storageFor = (scope: Exclude<AuthScope, 'none'>) =>
  scope === 'shop'
    ? phoneStorage
    : {
        get: (key: string) => sessionStorage.getItem(key),
        set: (key: string, value: string) => sessionStorage.setItem(key, value),
        remove: (key: string) => sessionStorage.removeItem(key),
      };

export function getToken(scope: Exclude<AuthScope, 'none'>): string | null {
  return storageFor(scope).get(TOKEN_KEYS[scope]);
}

export function setToken(scope: Exclude<AuthScope, 'none'>, token: string): void {
  storageFor(scope).set(TOKEN_KEYS[scope], token);
}

export function clearToken(scope: Exclude<AuthScope, 'none'>): void {
  storageFor(scope).remove(TOKEN_KEYS[scope]);
}

/** Au-delà, un réseau faible ne répondra plus : l'écran doit reprendre la main. */
const TIMEOUT_MS = 20_000;

interface ApiFetchOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  scope?: AuthScope;
  /** Joint les jetons d'appareil : seulement pour les requêtes qui vérifient un code ou un PIN. */
  device?: DeviceKind[];
}

function buildHeaders(scope: AuthScope, device: DeviceKind[] = []): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', 'X-App-Version': APP_VERSION };
  const token = scope === 'none' ? null : getToken(scope);
  if (token) headers.Authorization = `Bearer ${token}`;
  const deviceTokens = device.map(getDeviceToken).filter(Boolean);
  if (deviceTokens.length) headers['X-Device-Token'] = deviceTokens.join(',');
  return headers;
}

/** Prévient le serveur sans attendre ni signaler d'échec, même si la page se ferme. */
export async function notifyServer(method: 'POST' | 'DELETE', path: string): Promise<void> {
  if (!API_URL || !getToken('shop')) return;
  try {
    await fetch(`${API_URL}${path}`, { method, headers: buildHeaders('shop'), keepalive: true });
  } catch {
    // Hors réseau : l'accès admin expirera seul sur le serveur.
  }
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  try {
    return await sendRequest<T>(path, options);
  } catch (error) {
    // Accès admin expiré : on redemande le PIN, puis on renvoie la même requête une fois.
    const needsPin = error instanceof ServiceError && error.data.code === 'admin_required';
    if (needsPin && (await requestAdminAccess())) return sendRequest<T>(path, options);
    throw error;
  }
}

async function sendRequest<T>(path: string, options: ApiFetchOptions): Promise<T> {
  if (!API_URL) throw new Error('VITE_API_URL manque : aucune requête envoyée.');

  const { method = 'GET', body, scope = 'shop', device } = options;

  const token = scope === 'none' ? null : getToken(scope);
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  let res: Response;
  let text: string;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: buildHeaders(scope, device),
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: abort.signal,
    });
    text = await res.text();
  } finally {
    clearTimeout(timer);
  }
  const json = text ? JSON.parse(text) : null;

  if (!res.ok) {
    // Token boutique rejeté par le backend (expiré, révoqué...) : le state
    // local pense encore être authentifié tant que rien ne le corrige. On
    // notifie via un event plutôt qu'un import direct du store (éviterait
    // un cycle d'imports http.ts -> authStore -> services/client -> http.ts)
    // — App.tsx écoute cet event et déclenche le vrai logout().
    // Une réponse tardive d'une ancienne session ne ferme pas la nouvelle.
    if (res.status === 401 && scope === 'shop' && token === getToken('shop')) {
      window.dispatchEvent(new Event('boutik:shop-unauthorized'));
    }
    throw new ServiceError(json?.error ?? 'Une erreur est survenue', res.status, json ?? {});
  }

  return json as T;
}

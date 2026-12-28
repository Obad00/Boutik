// Client HTTP partagé par tous les services api/*.ts.
// Gère l'URL de base, le token Bearer (par guard), et la mise en forme des erreurs
// pour que les stores existants (qui font déjà try/catch autour des appels aux
// services) continuent de fonctionner sans changement.

import { ServiceError } from '../errors';
import { requestAdminAccess } from '../adminAccess';
import { getDeviceToken, type DeviceKind } from '../deviceToken';
import { APP_VERSION } from '../../lib/constants';

// Aucune adresse par défaut : vite.config.ts arrête déjà le dev et le build si elle manque.
const API_URL = import.meta.env.VITE_API_URL as string | undefined;

export type AuthScope = 'shop' | 'superadmin' | 'none';

const TOKEN_KEYS: Record<Exclude<AuthScope, 'none'>, string> = {
  shop: 'boutik_token',
  superadmin: 'boutik_superadmin_token',
};

export function getToken(scope: Exclude<AuthScope, 'none'>): string | null {
  return sessionStorage.getItem(TOKEN_KEYS[scope]);
}

export function setToken(scope: Exclude<AuthScope, 'none'>, token: string): void {
  sessionStorage.setItem(TOKEN_KEYS[scope], token);
}

export function clearToken(scope: Exclude<AuthScope, 'none'>): void {
  sessionStorage.removeItem(TOKEN_KEYS[scope]);
}

interface ApiFetchOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  scope?: AuthScope;
  /** Joint le jeton d'appareil : seulement pour les requêtes qui vérifient un code ou un PIN. */
  device?: DeviceKind;
}

function buildHeaders(scope: AuthScope, device?: DeviceKind): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', 'X-App-Version': APP_VERSION };
  const token = scope === 'none' ? null : getToken(scope);
  if (token) headers.Authorization = `Bearer ${token}`;
  const deviceToken = device ? getDeviceToken(device) : null;
  if (deviceToken) headers['X-Device-Token'] = deviceToken;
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

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: buildHeaders(scope, device),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  const json = text ? JSON.parse(text) : null;

  if (!res.ok) {
    // Token boutique rejeté par le backend (expiré, révoqué...) : le state
    // local pense encore être authentifié tant que rien ne le corrige. On
    // notifie via un event plutôt qu'un import direct du store (éviterait
    // un cycle d'imports http.ts -> authStore -> services/client -> http.ts)
    // — App.tsx écoute cet event et déclenche le vrai logout().
    if (res.status === 401 && scope === 'shop') {
      window.dispatchEvent(new Event('boutik:shop-unauthorized'));
    }
    throw new ServiceError(json?.error ?? 'Une erreur est survenue', res.status, json ?? {});
  }

  return json as T;
}

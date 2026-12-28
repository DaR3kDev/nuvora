import { Platform } from 'react-native';

import { authClient } from './auth-client';

type Options = { method?: 'POST' | 'PUT' | 'DELETE'; body?: unknown; signal?: AbortSignal };

export class RequestError extends Error {
  constructor(
    message: string,
    /** Missing when the server never answered. */
    readonly status?: number,
  ) {
    super(message);
  }
}

/**
 * The session ended on the server. Signing out also drops its signed cookie, which would keep the
 * app open for some minutes with everything failing, and takes the user to sign in.
 */
export const endSession = () => authClient.signOut().catch(() => {});

/** Calls the app's own API routes. Rejects with a message that can be shown to the user. */
export async function request<T>(path: string, { method, body, signal }: Options = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  // Browsers attach the session cookie by themselves. Phones read it from secure storage.
  if (Platform.OS !== 'web') headers.Cookie = await authClient.getCookie();
  let response: Response;
  try {
    response = await fetch(path, {
      method: method ?? 'GET',
      headers,
      credentials: Platform.OS === 'web' ? 'same-origin' : 'omit',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch {
    throw new RequestError('No hay conexión con el servidor. Revisa tu red e inténtalo de nuevo.');
  }
  const payload = await response.json().catch(() => null);
  if (response.status === 401) await endSession();
  if (!response.ok || payload === null) {
    throw new RequestError(
      payload?.error ?? 'El servidor no respondió bien. Inténtalo de nuevo.',
      response.status,
    );
  }
  return payload as T;
}

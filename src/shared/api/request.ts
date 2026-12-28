import { Platform } from 'react-native';

import { authClient } from './session/auth-client';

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

/** Phones wait forever for a connection that hangs, with the button to save turned off. */
const LONGEST_WAIT = 30_000;

/** Calls the app's own API routes. Rejects with a message that can be shown to the user. */
export async function request<T>(path: string, { method, body, signal }: Options = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  // Browsers attach the session cookie by themselves. Phones read it from secure storage.
  if (Platform.OS !== 'web') headers.Cookie = await authClient.getCookie();
  const controller = new AbortController();
  const stop = () => controller.abort();
  const timer = setTimeout(stop, LONGEST_WAIT);
  if (signal?.aborted) stop();
  signal?.addEventListener('abort', stop);
  let response: Response;
  let payload: (T & { error?: string }) | null;
  try {
    response = await fetch(path, {
      method: method ?? 'GET',
      headers,
      credentials: Platform.OS === 'web' ? 'same-origin' : 'omit',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    payload = await response.json().catch((reason) => {
      // Cut halfway. Anything else is an answer that is not JSON.
      if (controller.signal.aborted) throw reason;
      return null;
    });
  } catch {
    throw new RequestError('No hay conexión con el servidor. Revisa tu red e inténtalo de nuevo.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
  if (response.status === 401) await endSession();
  if (!response.ok || payload === null) {
    throw new RequestError(
      payload?.error ?? 'El servidor no respondió bien. Inténtalo de nuevo.',
      response.status,
    );
  }
  return payload;
}

/** The address of one record of `path`. */
export const recordPath = (path: string, id: string) => `${path}/${encodeURIComponent(id)}`;

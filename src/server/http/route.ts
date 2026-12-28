import { DrizzleQueryError } from 'drizzle-orm/errors';

import { getAuth } from '../auth/auth';

/** In characters. The largest request, a whole salary plan, takes far less. */
const MAX_BODY = 64 * 1024;

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

type Context = {
  /** Owner of everything the handler reads or writes. */
  userId: string;
  params: Record<string, string>;
  query: URLSearchParams;
  body: unknown;
};

type Options = {
  /**
   * Looks the session up in the database instead of trusting the signed cookie, which still works
   * some minutes after the session was closed from another device. Changes always do.
   */
  checkSession?: boolean;
};

/** Money of one person: neither the browser nor anything in between keeps a copy. */
const headers = { 'Cache-Control': 'no-store' };

/** Wraps an API route: requires a session, parses the request and turns errors into JSON. */
export function route(
  handler: (context: Context) => Promise<unknown>,
  { checkSession = false }: Options = {},
) {
  return async (request: Request, params: Record<string, string> = {}) => {
    try {
      const session = await getAuth().api.getSession({
        headers: request.headers,
        query: { disableCookieCache: checkSession || request.method !== 'GET' },
      });
      if (!session) throw new HttpError(401, 'Tu sesión terminó. Vuelve a entrar.');
      const body =
        request.method === 'POST' || request.method === 'PUT' ? await readJson(request) : undefined;
      const query = new URL(request.url).searchParams;
      const data = await handler({ userId: session.user.id, params, query, body });
      return Response.json(data ?? { ok: true }, { headers });
    } catch (error) {
      if (error instanceof HttpError) {
        return Response.json({ error: error.message }, { status: error.status, headers });
      }
      // The message of a failed query has its values: amounts and notes do not belong in a log.
      if (error instanceof DrizzleQueryError) console.error(error.query, error.cause);
      else console.error(error);
      return Response.json({ error: 'No se pudo acceder a tus datos.' }, { status: 500, headers });
    }
  };
}

const tooLarge = () => new HttpError(413, 'Eso es demasiado grande para guardarlo.');

async function readJson(request: Request) {
  // Requiring JSON makes browsers preflight cross-site writes.
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    throw new HttpError(415, 'Se esperaba JSON.');
  }
  if (Number(request.headers.get('content-length')) > MAX_BODY) throw tooLarge();
  const text = await request.text();
  if (text.length > MAX_BODY) throw tooLarge();
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new HttpError(400, 'El JSON no es válido.');
  }
}

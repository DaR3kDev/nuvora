import { getAuth } from '../auth/auth';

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

/** Wraps an API route: requires a session, parses the request and turns errors into JSON. */
export function route(handler: (context: Context) => Promise<unknown>) {
  return async (request: Request, params: Record<string, string> = {}) => {
    try {
      const session = await getAuth().api.getSession({ headers: request.headers });
      if (!session) throw new HttpError(401, 'Tu sesión terminó. Vuelve a entrar.');
      const body =
        request.method === 'POST' || request.method === 'PUT' ? await readJson(request) : undefined;
      const query = new URL(request.url).searchParams;
      const data = await handler({ userId: session.user.id, params, query, body });
      return Response.json(data ?? { ok: true });
    } catch (error) {
      if (error instanceof HttpError) {
        return Response.json({ error: error.message }, { status: error.status });
      }
      console.error(error);
      return Response.json({ error: 'No se pudo acceder a tus datos.' }, { status: 500 });
    }
  };
}

async function readJson(request: Request) {
  // Requiring JSON makes browsers preflight cross-site writes.
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    throw new HttpError(415, 'Se esperaba JSON.');
  }
  try {
    return (await request.json()) as unknown;
  } catch {
    throw new HttpError(400, 'El JSON no es válido.');
  }
}

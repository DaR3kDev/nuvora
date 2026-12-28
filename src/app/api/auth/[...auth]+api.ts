import { getAuth } from '~/server/auth/auth';
import { readBody } from '~/server/http/read-body';

/** In bytes. The longest one has a name, an email and a password. */
const MAX_BODY = 16 * 1024;

async function handler(request: Request) {
  if (request.method === 'GET') return getAuth().handler(request);
  const body = await readBody(request, MAX_BODY);
  if (body === null) return Response.json({ message: 'Too large' }, { status: 413 });
  const { url, method, headers } = request;
  return getAuth().handler(new Request(url, { method, headers, body: body || undefined }));
}

export { handler as GET, handler as POST };

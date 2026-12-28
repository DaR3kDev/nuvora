import { getAuth } from '~/server/auth/auth';

/** In bytes. The longest one has a name, an email and a password. */
const MAX_BODY = 16 * 1024;

function handler(request: Request) {
  if (Number(request.headers.get('content-length')) > MAX_BODY) {
    return Response.json({ message: 'Too large' }, { status: 413 });
  }
  return getAuth().handler(request);
}

export { handler as GET, handler as POST };

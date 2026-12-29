import { APIError, getIP } from 'better-auth/api';
import { and, eq, gt, sql } from 'drizzle-orm';
import { foldUsername } from '~/entities/session/model/username';

import { getDb } from '../db/client';
import { rateLimits, sessions, users } from '../db/schema';

/** Not longer than the longest one in `auth.ts`: Better Auth deletes the counts older than that. */
const WINDOW = 60 * 60_000;
const MAX_ATTEMPTS = 20;

type SignIn = {
  path: string;
  body?: Record<string, unknown>;
  headers?: Headers;
  context: { options: Parameters<typeof getIP>[1] };
};

/** Who they want to be, or `null` if this is not signing in with a password. */
function whoIs({ path, body }: SignIn) {
  if (path === '/sign-in/username' && typeof body?.username === 'string') {
    const username = foldUsername(body.username);
    return { name: username, column: eq(users.username, username) };
  }
  if (path === '/sign-in/email' && typeof body?.email === 'string') {
    const email = body.email.toLowerCase();
    return { name: email, column: eq(users.email, email) };
  }
  return null;
}

/** Hashed, because some people write their password where the username goes. */
async function keyOf(name: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(name));
  return `user:${Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

/** Whether they are already inside from there: nobody far away can leave them out of their home. */
async function isKnownPlace(user: ReturnType<typeof eq>, address: string | null) {
  if (!address) return false;
  const found = await getDb()
    .select({ id: sessions.id })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(user, eq(sessions.ipAddress, address), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return found.length > 0;
}

/**
 * Better Auth counts the attempts of each address. This counts those of each user, for who tries
 * from many. A user who does not exist is counted too, or the answer would tell who does.
 */
export async function countAttempt(request: SignIn) {
  const who = whoIs(request);
  if (!who) return;
  const key = await keyOf(who.name);
  const now = Date.now();
  const isOld = sql`${rateLimits.lastRequest} <= ${now - WINDOW}`;
  // Counted before looking at the password, and in one step: many at once do not slip through.
  const [{ count }] = await getDb()
    .insert(rateLimits)
    .values({ id: key, key, count: 1, lastRequest: now })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`CASE WHEN ${isOld} THEN 1 ELSE ${rateLimits.count} + 1 END`,
        lastRequest: sql`CASE WHEN ${isOld} THEN ${now} ELSE ${rateLimits.lastRequest} END`,
      },
    })
    .returning({ count: rateLimits.count });
  if (count <= MAX_ATTEMPTS) return;
  const address = request.headers ? getIP(request.headers, request.context.options) : null;
  if (await isKnownPlace(who.column, address)) return;
  throw new APIError('TOO_MANY_REQUESTS', {
    code: 'TOO_MANY_ATTEMPTS',
    message: 'Too many attempts for this user',
  });
}

/** Whoever got in was right: the next mistakes start again from zero. */
export async function forgetAttempts(request: SignIn) {
  const who = whoIs(request);
  if (who)
    await getDb()
      .delete(rateLimits)
      .where(eq(rateLimits.key, await keyOf(who.name)));
}

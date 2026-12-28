import type { BetterAuthPlugin } from 'better-auth';
import { APIError, createAuthEndpoint, sensitiveSessionMiddleware } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import { and, eq } from 'drizzle-orm';
import * as z from 'zod';
import { recoverSchema } from '~/entities/session/model/credentials';
import { foldCode, newCode } from '~/entities/session/model/recovery-code';
import { foldUsername } from '~/entities/session/model/username';

import { getDb } from '../db/client';
import { credentials, recoveryCodes, sessions, users } from '../db/schema';

/** A plain hash is enough: the code is random and far too long to guess. */
async function hashOf(code: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(foldCode(code)));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// The same answer for a user who does not exist and for a wrong code.
const noMatch = () =>
  new APIError('UNAUTHORIZED', {
    code: 'INVALID_RECOVERY_CODE',
    message: 'Invalid user or recovery code',
  });

/**
 * There is no email to send a link to. Instead, each user keeps a code that changes a forgotten
 * password once. It is shown when it is created, and only its hash is saved.
 */
export const recoveryCode = () =>
  ({
    id: 'recovery-code',
    endpoints: {
      /** A new code, which replaces the previous one. Asks for the password, like changing it. */
      createRecoveryCode: createAuthEndpoint(
        '/recovery-code',
        {
          method: 'POST',
          body: z.object({ password: z.string().max(128) }),
          use: [sensitiveSessionMiddleware],
        },
        async (ctx) => {
          const userId = ctx.context.session.user.id;
          const { internalAdapter, password } = ctx.context;
          const hash = (await internalAdapter.findCredentialAccount(userId))?.password;
          if (!hash || !(await password.verify({ hash, password: ctx.body.password }))) {
            throw new APIError('BAD_REQUEST', {
              code: 'INVALID_PASSWORD',
              message: 'Invalid password',
            });
          }
          const code = newCode();
          const row = { hash: await hashOf(code), createdAt: new Date() };
          await getDb()
            .insert(recoveryCodes)
            .values({ userId, ...row })
            .onConflictDoUpdate({ target: recoveryCodes.userId, set: row });
          return ctx.json({ code });
        },
      ),
      /** Changes the password, closes every session, opens one here and gives the next code. */
      recoverAccess: createAuthEndpoint(
        '/sign-in/recovery',
        { method: 'POST', body: recoverSchema },
        async (ctx) => {
          const { user: name, code, password } = ctx.body;
          const [user] = await getDb()
            .select({ id: users.id })
            .from(users)
            .where(
              name.includes('@')
                ? eq(users.email, name.toLowerCase())
                : eq(users.username, foldUsername(name)),
            );
          if (!user) throw noMatch();
          const used = and(
            eq(recoveryCodes.userId, user.id),
            eq(recoveryCodes.hash, await hashOf(code)),
          );
          const [known] = await getDb().select().from(recoveryCodes).where(used);
          if (!known) throw noMatch();

          const next = newCode();
          const row = { hash: await hashOf(next), createdAt: new Date() };
          const hash = await ctx.context.password.hash(password);
          await getDb().transaction(async (tx) => {
            // Replacing it is what uses it up: of two at once, only one finds it.
            const replaced = await tx
              .update(recoveryCodes)
              .set(row)
              .where(used)
              .returning({ userId: recoveryCodes.userId });
            if (replaced.length === 0) throw noMatch();
            await tx
              .update(credentials)
              .set({ password: hash, updatedAt: new Date() })
              .where(
                and(eq(credentials.userId, user.id), eq(credentials.providerId, 'credential')),
              );
            await tx.delete(sessions).where(eq(sessions.userId, user.id));
          });

          const { internalAdapter } = ctx.context;
          const found = await internalAdapter.findUserById(user.id);
          if (!found) throw noMatch();
          const session = await internalAdapter.createSession(user.id);
          await setSessionCookie(ctx, { session, user: found });
          return ctx.json({ code: next });
        },
      ),
    },
  }) satisfies BetterAuthPlugin;

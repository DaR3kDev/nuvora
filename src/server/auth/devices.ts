import { and, desc, eq, gt, ne } from 'drizzle-orm';
import { type Device, describeDevice } from '~/entities/session/model/device';

import { getDb } from '../db/client';
import { sessions } from '../db/schema';
import { HttpError } from '../http/route';

/** Where someone is signed in. Better Auth has a list too, but it gives the key of each session. */
export const devices = {
  async list(userId: string, sessionId: string): Promise<Device[]> {
    const rows = await getDb()
      .select({
        id: sessions.id,
        userAgent: sessions.userAgent,
        createdAt: sessions.createdAt,
        updatedAt: sessions.updatedAt,
      })
      .from(sessions)
      .where(and(eq(sessions.userId, userId), gt(sessions.expiresAt, new Date())))
      .orderBy(desc(sessions.updatedAt));
    return rows
      .map(({ id, userAgent, createdAt, updatedAt }) => ({
        id,
        ...describeDevice(userAgent),
        current: id === sessionId,
        since: createdAt.getTime(),
        lastUsed: updatedAt.getTime(),
      }))
      .sort((a, b) => Number(b.current) - Number(a.current));
  },

  async close(userId: string, sessionId: string, id: string) {
    // It would leave this device without knowing it: signing out also cleans what it keeps.
    if (id === sessionId) throw new HttpError(400, 'Para salir de aquí usa «Cerrar sesión».');
    const closed = await getDb()
      .delete(sessions)
      .where(and(eq(sessions.id, id), eq(sessions.userId, userId)))
      .returning({ id: sessions.id });
    if (closed.length === 0) throw new HttpError(404, 'Esa sesión ya estaba cerrada.');
  },

  async closeOthers(userId: string, sessionId: string) {
    await getDb()
      .delete(sessions)
      .where(and(eq(sessions.userId, userId), ne(sessions.id, sessionId)));
  },
};

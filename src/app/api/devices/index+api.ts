import { devices } from '~/server/auth/devices';
import { route } from '~/server/http/route';

// A device that was closed must not go on seeing the others.
export const GET = route(({ userId, sessionId }) => devices.list(userId, sessionId), {
  checkSession: true,
});

/** All of them, except the one that asks. */
export const DELETE = route(({ userId, sessionId }) => devices.closeOthers(userId, sessionId));

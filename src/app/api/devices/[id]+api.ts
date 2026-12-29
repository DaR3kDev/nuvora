import { devices } from '~/server/auth/devices';
import { route } from '~/server/http/route';

export const DELETE = route(({ userId, sessionId, params }) =>
  devices.close(userId, sessionId, params.id),
);

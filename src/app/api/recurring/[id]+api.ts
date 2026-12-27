import { route } from '~/server/http/route';
import { recurringRepository } from '~/server/repositories/recurring';

export const GET = route(({ userId, params }) => recurringRepository.get(userId, params.id));
export const PUT = route(({ userId, params, body }) =>
  recurringRepository.update(userId, params.id, body),
);
export const DELETE = route(({ userId, params }) => recurringRepository.remove(userId, params.id));

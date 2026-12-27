import { route } from '~/server/http/route';
import { transferRepository } from '~/server/repositories/transfers';

export const GET = route(({ userId, params }) => transferRepository.get(userId, params.id));
export const PUT = route(({ userId, params, body }) =>
  transferRepository.update(userId, params.id, body),
);
export const DELETE = route(({ userId, params }) => transferRepository.remove(userId, params.id));

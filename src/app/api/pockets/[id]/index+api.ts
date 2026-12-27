import { route } from '~/server/http/route';
import { pocketRepository } from '~/server/repositories/pockets';

export const GET = route(({ userId, params }) => pocketRepository.get(userId, params.id));
export const PUT = route(({ userId, params, body }) =>
  pocketRepository.update(userId, params.id, body),
);
export const DELETE = route(({ userId, params }) => pocketRepository.remove(userId, params.id));

import { route } from '~/server/http/route';
import { pocketRepository } from '~/server/repositories/pockets';

export const PUT = route(({ userId, params, body }) =>
  pocketRepository.setStatus(userId, params.id, body),
);

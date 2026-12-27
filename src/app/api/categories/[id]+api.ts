import { route } from '~/server/http/route';
import { categoryRepository } from '~/server/repositories/categories';

export const GET = route(({ userId, params }) => categoryRepository.get(userId, params.id));
export const PUT = route(({ userId, params, body }) =>
  categoryRepository.update(userId, params.id, body),
);
export const DELETE = route(({ userId, params }) => categoryRepository.remove(userId, params.id));

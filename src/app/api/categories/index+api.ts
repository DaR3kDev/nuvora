import { route } from '~/server/http/route';
import { categoryRepository } from '~/server/repositories/categories';

export const GET = route(({ userId }) => categoryRepository.list(userId));
export const POST = route(({ userId, body }) => categoryRepository.create(userId, body));

import { route } from '~/server/http/route';
import { transferRepository } from '~/server/repositories/transfers';

export const GET = route(({ userId, query }) =>
  transferRepository.list(userId, query.get('month') ?? ''),
);
export const POST = route(({ userId, body }) => transferRepository.create(userId, body));

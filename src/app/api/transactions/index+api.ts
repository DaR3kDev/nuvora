import { route } from '~/server/http/route';
import { transactionRepository } from '~/server/repositories/transactions';

export const GET = route(({ userId, query }) =>
  transactionRepository.list(userId, query.get('month') ?? ''),
);
export const POST = route(({ userId, body }) => transactionRepository.create(userId, body));

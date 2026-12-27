import { route } from '~/server/http/route';
import { transactionRepository } from '~/server/repositories/transactions';

export const GET = route(({ userId, query }) =>
  transactionRepository.search(userId, query.get('text') ?? ''),
);

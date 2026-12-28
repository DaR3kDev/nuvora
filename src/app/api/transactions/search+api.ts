import { route } from '~/server/http/route';
import { transactionRepository } from '~/server/repositories/transactions';

export const GET = route(({ userId, query }) => {
  const read = (name: string) => query.get(name) || undefined;
  return transactionRepository.search(userId, query.get('text') ?? '', {
    kind: read('kind'),
    from: read('from'),
    to: read('to'),
    min: read('min'),
    max: read('max'),
  });
});

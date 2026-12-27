import { route } from '~/server/http/route';
import { transactionRepository } from '~/server/repositories/transactions';

export const GET = route(({ userId, params }) => transactionRepository.get(userId, params.id));
export const PUT = route(({ userId, params, body }) =>
  transactionRepository.update(userId, params.id, body),
);
export const DELETE = route(({ userId, params }) =>
  transactionRepository.remove(userId, params.id),
);

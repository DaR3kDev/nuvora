import { route } from '~/server/http/route';
import { accountRepository } from '~/server/repositories/accounts';

export const GET = route(({ userId, params }) => accountRepository.get(userId, params.id));
export const PUT = route(({ userId, params, body }) =>
  accountRepository.update(userId, params.id, body),
);
export const DELETE = route(({ userId, params }) => accountRepository.remove(userId, params.id));

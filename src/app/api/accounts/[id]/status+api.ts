import { route } from '~/server/http/route';
import { accountRepository } from '~/server/repositories/accounts';

export const PUT = route(({ userId, params, body }) =>
  accountRepository.setArchived(userId, params.id, body),
);

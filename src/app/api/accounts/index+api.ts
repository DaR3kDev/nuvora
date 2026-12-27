import { route } from '~/server/http/route';
import { accountRepository } from '~/server/repositories/accounts';

export const GET = route(({ userId }) => accountRepository.list(userId));
export const POST = route(({ userId, body }) => accountRepository.create(userId, body));

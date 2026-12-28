import { route } from '~/server/http/route';
import { accountRepository } from '~/server/repositories/accounts';

export const GET = route(({ userId, params }) => accountRepository.cardStatus(userId, params.id));

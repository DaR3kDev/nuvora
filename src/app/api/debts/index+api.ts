import { route } from '~/server/http/route';
import { debtRepository } from '~/server/repositories/debts';

export const GET = route(({ userId }) => debtRepository.list(userId));
export const POST = route(({ userId, body }) => debtRepository.create(userId, body));

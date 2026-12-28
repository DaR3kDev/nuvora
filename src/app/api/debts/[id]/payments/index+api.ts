import { route } from '~/server/http/route';
import { debtRepository } from '~/server/repositories/debts';

export const POST = route(({ userId, params, body }) =>
  debtRepository.addPayment(userId, params.id, body),
);

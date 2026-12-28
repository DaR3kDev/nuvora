import { route } from '~/server/http/route';
import { debtRepository } from '~/server/repositories/debts';

export const PUT = route(({ userId, params, body }) =>
  debtRepository.update(userId, params.id, body),
);
export const DELETE = route(({ userId, params }) => debtRepository.remove(userId, params.id));

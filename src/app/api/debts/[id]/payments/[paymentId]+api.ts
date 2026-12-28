import { route } from '~/server/http/route';
import { debtRepository } from '~/server/repositories/debts';

export const PUT = route(({ userId, params, body }) =>
  debtRepository.updatePayment(userId, params.id, params.paymentId, body),
);
export const DELETE = route(({ userId, params }) =>
  debtRepository.removePayment(userId, params.id, params.paymentId),
);

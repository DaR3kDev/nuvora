import { route } from '~/server/http/route';
import { budgetRepository } from '~/server/repositories/budgets';

export const PUT = route(({ userId, params, body }) =>
  budgetRepository.save(userId, params.id, body),
);
export const DELETE = route(({ userId, params }) => budgetRepository.remove(userId, params.id));

import { route } from '~/server/http/route';
import { budgetRepository } from '~/server/repositories/budgets';

export const GET = route(({ userId, query }) =>
  budgetRepository.list(userId, query.get('month') ?? ''),
);

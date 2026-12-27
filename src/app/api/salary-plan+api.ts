import { route } from '~/server/http/route';
import { salaryPlanRepository } from '~/server/repositories/salary-plan';

export const GET = route(({ userId, query }) =>
  salaryPlanRepository.getMonth(userId, query.get('month') ?? ''),
);
export const PUT = route(({ userId, body }) => salaryPlanRepository.save(userId, body));
export const DELETE = route(({ userId }) => salaryPlanRepository.remove(userId));

import { route } from '~/server/http/route';
import { getSalaryMonth } from '~/server/reports/salary-month';
import { salaryPlanRepository } from '~/server/repositories/salary-plan';

export const GET = route(({ userId, query }) => getSalaryMonth(userId, query.get('month') ?? ''));
export const PUT = route(({ userId, body }) => salaryPlanRepository.save(userId, body));
export const DELETE = route(({ userId }) => salaryPlanRepository.remove(userId));

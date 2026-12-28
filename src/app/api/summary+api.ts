import { route } from '~/server/http/route';
import { getSummary } from '~/server/reports/summary';

export const GET = route(({ userId, query }) => getSummary(userId, query.get('month') ?? ''));

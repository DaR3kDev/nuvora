import { route } from '~/server/http/route';
import { getSummary } from '~/server/repositories/summary';

export const GET = route(({ userId, query }) => getSummary(userId, query.get('month') ?? ''));

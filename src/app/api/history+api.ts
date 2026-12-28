import { route } from '~/server/http/route';
import { getHistory } from '~/server/reports/history';

export const GET = route(({ userId, query }) => getHistory(userId, query.get('month') ?? ''));

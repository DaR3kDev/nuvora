import { route } from '~/server/http/route';
import { getHistory } from '~/server/repositories/history';

export const GET = route(({ userId, query }) => getHistory(userId, query.get('month') ?? ''));

import { route } from '~/server/http/route';
import { streakRepository } from '~/server/repositories/streak';

export const GET = route(({ userId, query }) =>
  streakRepository.get(userId, query.get('day') ?? ''),
);

export const POST = route(({ userId, body }) => streakRepository.markQuiet(userId, body));

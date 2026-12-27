import { route } from '~/server/http/route';
import { recurringRepository } from '~/server/repositories/recurring';

export const GET = route(({ userId }) => recurringRepository.list(userId));
export const POST = route(({ userId, body }) => recurringRepository.create(userId, body));

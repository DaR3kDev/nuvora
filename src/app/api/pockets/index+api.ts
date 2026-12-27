import { route } from '~/server/http/route';
import { pocketRepository } from '~/server/repositories/pockets';

export const GET = route(({ userId }) => pocketRepository.list(userId));
export const POST = route(({ userId, body }) => pocketRepository.create(userId, body));

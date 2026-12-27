import { route } from '~/server/http/route';
import { pocketRepository } from '~/server/repositories/pockets';

export const POST = route(({ userId, body }) => pocketRepository.move(userId, body));

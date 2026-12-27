import { route } from '~/server/http/route';
import { pocketRepository } from '~/server/repositories/pockets';

export const GET = route(({ userId, params }) => pocketRepository.listMovements(userId, params.id));

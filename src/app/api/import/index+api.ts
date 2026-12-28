import { route } from '~/server/http/route';
import { importRepository } from '~/server/repositories/import';

export const POST = route(({ userId, body }) => importRepository.add(userId, body));

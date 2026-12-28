import { route } from '~/server/http/route';
import { exportMovements } from '~/server/reports/export';

export const GET = route(({ userId }) => exportMovements(userId), { checkSession: true });

import { useQuery } from '@tanstack/react-query';
import { monthQuery } from '~/shared/api';

import type { History } from '../model/history';

/** The months up to `last`. */
export const useHistory = (last: string) =>
  useQuery(monthQuery<History>(['history'], '/api/history', last));

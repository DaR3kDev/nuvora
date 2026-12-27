import { useQuery } from '@tanstack/react-query';
import { request } from '~/shared/api';

import type { Summary } from '../model/summary';

export const useSummary = (month: string, enabled = true) =>
  useQuery({
    queryKey: ['summary', month],
    queryFn: ({ signal }) => request<Summary>(`/api/summary?month=${month}`, { signal }),
    enabled,
  });

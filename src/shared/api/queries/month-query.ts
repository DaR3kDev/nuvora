import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { request } from '../request';

/** What the server knows of one month. Months already seen stay at hand to go back to them. */
export const monthQuery = <T>(key: readonly string[], path: string, month: string | null) =>
  queryOptions({
    queryKey: [...key, month],
    queryFn: ({ signal }) => request<T>(`${path}?month=${month}`, { signal }),
    enabled: month !== null,
    gcTime: 30 * 60_000,
  });

/**
 * For screens with a month picker: the month before stays on screen until the new one arrives.
 * Meanwhile the query says `isPlaceholderData`.
 */
export const keepLastMonth = { placeholderData: keepPreviousData };

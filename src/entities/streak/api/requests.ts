import { useQuery } from '@tanstack/react-query';

import { queryClient, request, useOutbox } from '~/shared/api';
import { useToday } from '~/shared/lib';

import { type Streak, withWaiting } from '../model/streak';

const path = '/api/streak';

/** Nothing while it is not known. */
export function useStreak(enabled = true) {
  const today = useToday();
  const waiting = useOutbox().some(({ date, problem }) => date === today && !problem);
  const { data } = useQuery({
    queryKey: ['streak', today],
    queryFn: ({ signal }) => request<Streak>(`${path}?day=${today}`, { signal }),
    enabled,
  });
  return data && withWaiting(data, waiting);
}

/** Says that nothing was spent that day. Twice is the same as once. */
export async function markQuietDay(date: string) {
  const streak = await request<Streak>(path, { method: 'POST', body: { date } });
  queryClient.setQueryData(['streak', date], streak);
}

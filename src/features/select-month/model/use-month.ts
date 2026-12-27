import { create } from 'zustand';
import { useToday } from '~/shared/lib';

/** `null` follows the calendar, so a new month shows up by itself. */
const useChosenMonth = create<{ chosen: string | null }>(() => ({ chosen: null }));

/** Month being looked at. Shared so that it stays the same when moving between tabs. */
export function useMonth() {
  const current = useToday().slice(0, 7);
  const { chosen } = useChosenMonth();
  return {
    month: chosen ?? current,
    setMonth: (month: string) =>
      useChosenMonth.setState({ chosen: month === current ? null : month }),
  };
}

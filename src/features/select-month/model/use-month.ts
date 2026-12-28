import { create } from 'zustand';
import { useCurrentMonth, useMonthStart } from '~/entities/session';
import { withStart } from '~/shared/lib';

/** `null` follows the calendar, so a new month shows up by itself. */
const useChosenMonth = create<{ chosen: string | null }>(() => ({ chosen: null }));

/** Month being looked at. Shared so that it stays the same when moving between tabs. */
export function useMonth() {
  const current = useCurrentMonth();
  const start = useMonthStart();
  const { chosen } = useChosenMonth();
  return {
    // The day it starts on may have changed since it was chosen.
    month: chosen ? withStart(chosen, start) : current,
    setMonth: (month: string) =>
      useChosenMonth.setState({ chosen: month === current ? null : month }),
  };
}

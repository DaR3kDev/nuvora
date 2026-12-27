import { create } from 'zustand';
import { currentMonth } from '~/shared/lib';

type MonthStore = { month: string; setMonth: (month: string) => void };

/** Month being looked at. Shared so that it stays the same when moving between tabs. */
export const useMonthStore = create<MonthStore>((set) => ({
  month: currentMonth(),
  setMonth: (month) => set({ month }),
}));

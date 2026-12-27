/** Months shown side by side. */
export const HISTORY_MONTHS = 6;

export type History = {
  /** From the oldest to the one asked for. */
  months: { month: string; income: number; expense: number }[];
  /** What was spent in each category, in the same order as `months`. */
  categories: { id: string; name: string; totals: number[] }[];
};

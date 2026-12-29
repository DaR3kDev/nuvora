import * as z from 'zod';

/** Hours of the day the user can choose for the daily one. */
export const dailyHours = [8, 12, 18, 20, 22] as const;
export type DailyHour = (typeof dailyHours)[number];

export const dailyTimes = [1, 2, 3] as const;
export type DailyTimes = (typeof dailyTimes)[number];

export const reminderSettingsSchema = z.object({
  /** The choice belongs to one user. */
  userId: z.string(),
  /** The day before each payment that repeats. */
  payments: z.boolean(),
  /** To record what was spent. `null` when it is off. */
  daily: z.union(dailyHours.map((hour) => z.literal(hour))).nullable(),
  // The ones below came later: what was saved before does not have them.
  /** How many times a day, while nothing has been written down. */
  times: z.union(dailyTimes.map((times) => z.literal(times))).default(1),
  /** When a category is close to its limit, or over it. */
  budgets: z.boolean().default(false),
  /** How the month went, the day after it ends. */
  monthEnd: z.boolean().default(false),
});
export type ReminderSettings = z.infer<typeof reminderSettingsSchema>;

/** When each budget is announced, by its month, category and how full it is. */
export const budgetWarningsSchema = z.record(z.string(), z.number());
export type BudgetWarnings = z.infer<typeof budgetWarningsSchema>;

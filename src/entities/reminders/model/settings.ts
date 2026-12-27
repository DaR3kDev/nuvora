import * as z from 'zod';

/** Hours of the day the user can choose for the daily one. */
export const dailyHours = [8, 12, 18, 20, 22] as const;
export type DailyHour = (typeof dailyHours)[number];

export const reminderSettingsSchema = z.object({
  /** The choice belongs to one user. */
  userId: z.string(),
  /** The day before each payment that repeats. */
  payments: z.boolean(),
  /** To record what was spent. `null` when it is off. */
  daily: z.union(dailyHours.map((hour) => z.literal(hour))).nullable(),
});
export type ReminderSettings = z.infer<typeof reminderSettingsSchema>;

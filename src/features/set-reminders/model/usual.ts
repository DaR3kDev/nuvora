import type { ReminderSettings } from '~/entities/reminders';

/** What a yes turns on. Each one can be changed later. */
export const usualReminders = {
  daily: 20,
  times: 2,
  payments: true,
  budgets: true,
  monthEnd: true,
} as const satisfies Omit<ReminderSettings, 'userId'>;

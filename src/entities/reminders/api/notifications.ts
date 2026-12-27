import type { Reminder } from '../model/reminder';

/** Only on phones. See `notifications.native.ts`. */
export const askToNotify = async () => false;
export async function scheduleReminders(_reminders: Reminder[]) {}

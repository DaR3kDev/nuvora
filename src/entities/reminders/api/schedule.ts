import { replaceScheduled, type ScheduledNotice } from '~/shared/notifications';

let last: Promise<void> = Promise.resolve();
let scheduled: string | null = null;

/**
 * Replaces the ones that were waiting. In order, so two changes in a row do not mix, and only if
 * they are others: it is dozens of calls to the phone, and most movements change none.
 */
export function scheduleReminders(reminders: ScheduledNotice[]) {
  const wanted = JSON.stringify(reminders);
  last = last
    .then(async () => {
      if (wanted === scheduled) return;
      scheduled = null;
      await replaceScheduled(reminders);
      scheduled = wanted;
    })
    // Without them the app works the same. The next change tries again.
    .catch(() => {});
  return last;
}

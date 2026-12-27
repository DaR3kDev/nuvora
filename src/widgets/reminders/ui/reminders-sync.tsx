import { useEffect } from 'react';

import { useRecurringList } from '~/entities/recurring';
import { canRemind, scheduleReminders, useReminderSettings } from '~/entities/reminders';
import { useSession } from '~/entities/session';

import { toReminders } from '../model/reminders';

/** Leaves in the phone the reminders the user chose, and none once they sign out. */
export function RemindersSync() {
  const { user } = useSession();
  if (!canRemind) return null;
  return user ? <UserReminders userId={user.id} /> : <NoReminders />;
}

function NoReminders() {
  useEffect(() => {
    scheduleReminders([]);
  }, []);
  return null;
}

function UserReminders({ userId }: { userId: string }) {
  const settings = useReminderSettings(userId);
  const { payments, daily } = settings;
  const { data } = useRecurringList(payments);
  const ready = !payments || data !== undefined;
  useEffect(() => {
    if (ready) scheduleReminders(toReminders({ userId, payments, daily }, data ?? [], new Date()));
  }, [ready, userId, payments, daily, data]);
  return null;
}

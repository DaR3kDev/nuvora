import { useEffect } from 'react';

import { useAccounts } from '~/entities/account';
import { useDebts } from '~/entities/debt';
import { useRecurringList } from '~/entities/recurring';
import { canRemind, scheduleReminders, useReminderSettings } from '~/entities/reminders';
import { useSession } from '~/entities/session';

import { useToday } from '~/shared/lib';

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
  const recurring = useRecurringList(payments).data;
  const debts = useDebts(payments).data;
  const accounts = useAccounts().data;
  const today = useToday();
  const ready = !payments || (recurring && debts && accounts);
  useEffect(() => {
    if (!ready) return;
    const data = { recurring: recurring ?? [], debts: debts ?? [], accounts: accounts ?? [] };
    scheduleReminders(toReminders({ userId, payments, daily }, data, today, new Date()));
  }, [ready, userId, payments, daily, recurring, debts, accounts, today]);
  return null;
}

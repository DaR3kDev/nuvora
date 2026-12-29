import { useEffect } from 'react';

import { useAccounts } from '~/entities/account';
import { useBudgets } from '~/entities/budget';
import { useDebts } from '~/entities/debt';
import { useRecurringList } from '~/entities/recurring';
import {
  canRemind,
  readBudgetWarnings,
  scheduleReminders,
  useReminderSettings,
  writeBudgetWarnings,
} from '~/entities/reminders';
import { useCurrentMonth, useSession } from '~/entities/session';
import { useStreak } from '~/entities/streak';
import { useToday } from '~/shared/lib';

import { budgetReminders } from '../model/budgets';
import { dailyReminders } from '../model/daily';
import { inOrder, monthEndReminders, paymentReminders } from '../model/reminders';

/** Saving something refreshes several lists, one after the other. */
const SETTLE = 800;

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
  const { payments, daily, times, budgets: warns, monthEnd } = settings;
  const today = useToday();
  const month = useCurrentMonth();
  const recurring = useRecurringList(payments).data;
  const debts = useDebts(payments).data;
  const accounts = useAccounts().data;
  const budgets = useBudgets(warns ? month : null).data;
  const streak = useStreak(daily !== null);
  const days = streak?.days ?? 0;
  const doneToday = streak?.today;
  const ready =
    (!payments || (recurring && debts && accounts)) &&
    (!warns || budgets) &&
    (daily === null || doneToday !== undefined);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      const now = new Date();
      const reminders = [];
      if (daily !== null) {
        reminders.push(
          ...dailyReminders({ hour: daily, times, streak: { days, today: !!doneToday } }, now),
        );
      }
      if (payments) {
        const data = { recurring: recurring ?? [], debts: debts ?? [], accounts: accounts ?? [] };
        reminders.push(...paymentReminders(data, today, now));
      }
      if (warns) {
        const told = readBudgetWarnings();
        const { reminders: about, warnings } = budgetReminders(budgets ?? [], month, told, now);
        if (JSON.stringify(told) !== JSON.stringify(warnings)) writeBudgetWarnings(warnings);
        reminders.push(...about);
      }
      if (monthEnd) reminders.push(...monthEndReminders(month, now));
      scheduleReminders(inOrder(reminders));
    }, SETTLE);
    return () => clearTimeout(timer);
  }, [
    ready,
    daily,
    times,
    payments,
    warns,
    monthEnd,
    recurring,
    debts,
    accounts,
    budgets,
    days,
    doneToday,
    month,
    today,
  ]);
  return null;
}

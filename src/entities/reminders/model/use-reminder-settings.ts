import { create } from 'zustand';

import { readReminderSettings, writeReminderSettings } from '../api/storage';
import type { ReminderSettings } from './settings';

const useStore = create<{ settings: ReminderSettings | null }>(() => ({
  settings: readReminderSettings(),
}));

const off = { payments: false, daily: null, times: 1, budgets: false, monthEnd: false } as const;

/** Nothing is announced until the user asks for it. */
const settingsOf = (userId: string, settings: ReminderSettings | null): ReminderSettings =>
  settings?.userId === userId ? settings : { userId, ...off };

export const useReminderSettings = (userId: string) => settingsOf(userId, useStore().settings);

/** Whether this person ever chose something about them. */
export const useHasReminders = (userId: string) => useStore().settings?.userId === userId;

export function setReminders(userId: string, changes: Partial<Omit<ReminderSettings, 'userId'>>) {
  const settings = { ...settingsOf(userId, useStore.getState().settings), ...changes };
  writeReminderSettings(settings);
  useStore.setState({ settings });
}

import { create } from 'zustand';

import { readReminderSettings, writeReminderSettings } from '../api/storage';
import type { ReminderSettings } from './settings';

const useStore = create<{ settings: ReminderSettings | null }>(() => ({
  settings: readReminderSettings(),
}));

/** Nothing is announced until the user asks for it. */
const settingsOf = (userId: string, settings: ReminderSettings | null): ReminderSettings =>
  settings?.userId === userId ? settings : { userId, payments: false, daily: null };

export const useReminderSettings = (userId: string) => settingsOf(userId, useStore().settings);

export function setReminders(userId: string, changes: Partial<Omit<ReminderSettings, 'userId'>>) {
  const settings = { ...settingsOf(userId, useStore.getState().settings), ...changes };
  writeReminderSettings(settings);
  useStore.setState({ settings });
}

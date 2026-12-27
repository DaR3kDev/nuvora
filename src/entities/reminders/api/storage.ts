import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { type ReminderSettings, reminderSettingsSchema } from '../model/settings';

const KEY = 'nuvora.reminders';
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

/** Browsers cannot announce anything with the page closed. */
export const canRemind = Platform.OS !== 'web';

export function readReminderSettings(): ReminderSettings | null {
  if (!canRemind) return null;
  try {
    const saved = SecureStore.getItem(KEY, options);
    return saved === null ? null : reminderSettingsSchema.parse(JSON.parse(saved));
  } catch {
    return null;
  }
}

export function writeReminderSettings(settings: ReminderSettings) {
  SecureStore.setItem(KEY, JSON.stringify(settings), options);
}

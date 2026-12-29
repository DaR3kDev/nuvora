import { Platform } from 'react-native';
import { savedValue } from '~/shared/secure-storage';

import {
  type BudgetWarnings,
  budgetWarningsSchema,
  type ReminderSettings,
  reminderSettingsSchema,
} from '../model/settings';

const saved = savedValue('nuvora.reminders', reminderSettingsSchema);
const warnings = savedValue('nuvora.budget-warnings', budgetWarningsSchema);

/** Browsers cannot announce anything with the page closed. */
export const canRemind = Platform.OS !== 'web';

export function readReminderSettings(): ReminderSettings | null {
  if (!canRemind) return null;
  try {
    return saved.read();
  } catch {
    return null;
  }
}

export const writeReminderSettings = saved.write;

export function readBudgetWarnings(): BudgetWarnings {
  try {
    return warnings.read() ?? {};
  } catch {
    return {};
  }
}

export const writeBudgetWarnings = warnings.write;

import { Platform } from 'react-native';
import { savedValue } from '~/shared/secure-storage';

import { type Attempts, attemptsSchema, noAttempts } from '../model/attempts';
import { type LockSettings, lockSettingsSchema } from '../model/settings';

const savedSettings = savedValue('nuvora.lock', lockSettingsSchema);
const savedAttempts = savedValue('nuvora.lock-attempts', attemptsSchema);

/** Browsers have neither secure storage nor a system prompt, so there is no lock on web. */
export const canLock = Platform.OS !== 'web';

/** No PIN matches these, so the only way out is to sign in again. */
const unreadable: LockSettings = { userId: null, salt: '', hash: '', biometrics: false, delay: 0 };

export function readSettings(): LockSettings | null {
  if (!canLock) return null;
  try {
    return savedSettings.read();
  } catch {
    // Damaged settings must not open the app.
    return unreadable;
  }
}

export const writeSettings = savedSettings.write;

export function readAttempts(): Attempts {
  if (!canLock) return noAttempts;
  try {
    return savedAttempts.read() ?? noAttempts;
  } catch {
    return noAttempts;
  }
}

export const writeAttempts = savedAttempts.write;

export async function deleteLock() {
  if (!canLock) return;
  await savedSettings.remove();
  await savedAttempts.remove();
}

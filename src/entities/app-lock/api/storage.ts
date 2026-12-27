import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { type Attempts, attemptsSchema, noAttempts } from '../model/attempts';
import { type LockSettings, lockSettingsSchema } from '../model/settings';

const SETTINGS = 'nuvora.lock';
const ATTEMPTS = 'nuvora.lock-attempts';
// Never copied to a backup or another phone.
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

/** Browsers have neither secure storage nor a system prompt, so there is no lock on web. */
export const canLock = Platform.OS !== 'web';

/** No PIN matches these, so the only way out is to sign in again. */
const unreadable: LockSettings = { userId: null, salt: '', hash: '', biometrics: false, delay: 0 };

export function readSettings(): LockSettings | null {
  if (!canLock) return null;
  try {
    const saved = SecureStore.getItem(SETTINGS, options);
    return saved === null ? null : lockSettingsSchema.parse(JSON.parse(saved));
  } catch {
    // Damaged settings must not open the app.
    return unreadable;
  }
}

export function writeSettings(settings: LockSettings) {
  SecureStore.setItem(SETTINGS, JSON.stringify(settings), options);
}

export function readAttempts(): Attempts {
  if (!canLock) return noAttempts;
  try {
    const saved = SecureStore.getItem(ATTEMPTS, options);
    return saved === null ? noAttempts : attemptsSchema.parse(JSON.parse(saved));
  } catch {
    return noAttempts;
  }
}

export function writeAttempts(attempts: Attempts) {
  SecureStore.setItem(ATTEMPTS, JSON.stringify(attempts), options);
}

export async function deleteLock() {
  if (!canLock) return;
  await SecureStore.deleteItemAsync(SETTINGS, options);
  await SecureStore.deleteItemAsync(ATTEMPTS, options);
}

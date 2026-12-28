import * as SecureStore from 'expo-secure-store';
import type * as z from 'zod';

// Never copied to a backup or another phone.
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

/** One value in the secure storage of the phone. Browsers have none: check before using it. */
export const savedValue = <T>(key: string, schema: z.ZodType<T>) => ({
  /** `null` when nothing was saved. Fails when what is there cannot be understood. */
  read(): T | null {
    const saved = SecureStore.getItem(key, options);
    return saved === null ? null : schema.parse(JSON.parse(saved));
  },
  write: (value: T) => SecureStore.setItem(key, JSON.stringify(value), options),
  remove: () => SecureStore.deleteItemAsync(key, options),
});

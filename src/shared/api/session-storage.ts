import * as SecureStore from 'expo-secure-store';

const known = new Map<string, string | null>();

/**
 * The system's secure storage, read once per key. Every request needs the session, and decrypting it
 * each time makes them wait in line.
 */
export const sessionStorage = {
  getItem(key: string) {
    const value = known.get(key) ?? SecureStore.getItem(key);
    known.set(key, value);
    return value;
  },
  async getItemAsync(key: string) {
    const saved = known.get(key) ?? (await SecureStore.getItemAsync(key));
    // A write may have finished while this was reading.
    const value = known.get(key) ?? saved;
    known.set(key, value);
    return value;
  },
  setItem(key: string, value: string) {
    SecureStore.setItem(key, value);
    known.set(key, value);
  },
  async setItemAsync(key: string, value: string) {
    await SecureStore.setItemAsync(key, value);
    known.set(key, value);
  },
};

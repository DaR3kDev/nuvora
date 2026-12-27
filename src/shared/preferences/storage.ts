import * as SecureStore from 'expo-secure-store';

const KEY = 'nuvora.preferences';

// Not secret, but it is the only storage that can be read before the first screen is drawn.
export const readSaved = () => SecureStore.getItem(KEY);
export const writeSaved = (value: string) => SecureStore.setItem(KEY, value);

import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';

/**
 * Signs in against the app's own API. On phones the session is kept in the system's secure storage;
 * on web, in an HTTP-only cookie. Expo Router provides `location` on phones too.
 */
export const authClient = createAuthClient({
  baseURL: typeof window === 'undefined' ? undefined : window.location?.origin,
  plugins: [expoClient({ scheme: 'nuvora', storagePrefix: 'nuvora', storage: SecureStore })],
});

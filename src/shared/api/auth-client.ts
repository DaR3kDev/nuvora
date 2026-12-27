import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';

import { sessionStorage } from './session-storage';

/**
 * Signs in against the app's own API. On phones the session is kept in the system's secure storage;
 * on web, in an HTTP-only cookie. `index.ts` provides `location` on
 * phones too.
 */
export const authClient = createAuthClient({
  baseURL: typeof window === 'undefined' ? undefined : window.location?.origin,
  plugins: [expoClient({ scheme: 'nuvora', storagePrefix: 'nuvora', storage: sessionStorage })],
});

import { focusManager, QueryCache, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

import { authClient } from './auth-client';
import { RequestError } from './request';

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    // The session ended on the server: reading it again sends the user to sign in.
    onError: (error) => {
      if (error instanceof RequestError && error.status === 401) {
        authClient.$store.notify('$sessionSignal');
      }
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Offline, browsers would leave queries waiting in silence. This way they fail and say so.
      networkMode: 'always',
      refetchOnReconnect: true,
      // Retrying only helps when the server did not answer or failed by itself.
      retry: (count, error) =>
        count < 2 && !(error instanceof RequestError && (error.status ?? 500) < 500),
    },
  },
});

// Browsers report focus by themselves. On phones, coming back to the app refreshes stale data.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
}

/**
 * Balances, summaries and lists all depend on each other, so any change refreshes everything. What
 * is not on screen is forgotten: a form opened later would start from the old values and save them.
 */
export function refreshAll() {
  queryClient.removeQueries({ type: 'inactive' });
  return queryClient.invalidateQueries();
}

import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

import { RequestError } from '../request';

export const queryClient = new QueryClient({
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

import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { today } from './date';

function subscribe(onChange: () => void) {
  const subscription = AppState.addEventListener('change', onChange);
  return () => subscription.remove();
}

const read = () => today();

/** Today as YYYY-MM-DD. The app can stay open for days, so it is read again on coming back to it. */
export const useToday = () => useSyncExternalStore(subscribe, read, read);

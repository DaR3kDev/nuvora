import { addNetworkStateListener } from 'expo-network';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useAccounts } from '~/entities/account';
import { useCategories } from '~/entities/category';
import { useSession } from '~/entities/session';
import { keepsOutbox, outbox, useOutbox } from '~/shared/api';

/** The phone can say it is connected without reaching the server. */
const RETRY = 60_000;

/** Sends what was recorded without a connection, as soon as there is one. */
export function OutboxSync() {
  const { user } = useSession();
  return keepsOutbox && user ? <Sync userId={user.id} /> : null;
}

function Sync({ userId }: { userId: string }) {
  // Always at hand: without them, the form of a new movement does not open offline.
  useAccounts();
  useCategories();
  const waiting = useOutbox().some(({ problem }) => !problem);

  useEffect(() => {
    outbox.open(userId);
    outbox.sendAll();
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') outbox.sendAll();
    });
    const network = addNetworkStateListener(({ isConnected }) => {
      if (isConnected) outbox.sendAll();
    });
    return () => {
      app.remove();
      network.remove();
      outbox.open(null);
    };
  }, [userId]);

  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => outbox.sendAll(), RETRY);
    return () => clearInterval(timer);
  }, [waiting]);

  return null;
}

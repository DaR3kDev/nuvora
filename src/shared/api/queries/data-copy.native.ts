import { type DehydratedState, dehydrate, hydrate } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import { type ReactNode, useEffect, useState } from 'react';

import { queryClient } from './query-client';

/** Increase it when the shape of an answer changes: older copies are then ignored. */
const VERSION = 2;

/** What the tabs show. The rest is asked for when it opens. */
const topics = [
  'accounts',
  'budgets',
  'categories',
  'pockets',
  'streak',
  'summary',
  'transactions',
  'transfers',
];

type Copy = { version: number; userId: string; state: DehydratedState };

// In the app's private storage and out of the phone's backups.
const file = () => new File(Paths.cache, 'nuvora-data.json');

function restore(userId: string) {
  try {
    const copy: Copy = JSON.parse(file().textSync());
    if (copy.version !== VERSION || copy.userId !== userId) return;
    hydrate(queryClient, copy.state);
    // Old until the server answers: every screen asks again, and no form starts from these values.
    for (const query of queryClient.getQueryCache().getAll()) query.invalidate();
  } catch {
    // There is no copy yet, or it cannot be read. The app starts as it did the first time.
  }
}

function save(userId: string) {
  const state = dehydrate(queryClient, {
    shouldDehydrateQuery: ({ state, queryKey }) =>
      state.status === 'success' &&
      topics.includes(queryKey[0] as string) &&
      queryKey[1] !== 'detail' &&
      queryKey[1] !== 'movements' &&
      queryKey[1] !== 'search',
  });
  try {
    file().writeSync(JSON.stringify({ version: VERSION, userId, state } satisfies Copy));
  } catch {
    // Without space there is no copy, and the app works the same.
  }
}

function remove() {
  try {
    file().delete();
  } catch {
    // There was none.
  }
}

type Props = { userId: string | null; children: ReactNode };

/**
 * Keeps on the phone the last data of the tabs, so the app opens showing it instead of waiting for
 * the server. It belongs to one user and is deleted on signing out.
 */
export function DataCopy({ userId, children }: Props) {
  const [restoredFor, setRestoredFor] = useState<string | null>(null);
  if (userId !== restoredFor) {
    // Before the first screen is drawn, so it never shows an empty state in between.
    if (userId) restore(userId);
    setRestoredFor(userId);
  }

  useEffect(() => {
    if (!userId) {
      remove();
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated' || event.action.type !== 'success') return;
      // Several answers arrive together: they are written once.
      clearTimeout(timer);
      timer = setTimeout(() => save(userId), 1000);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [userId]);

  return children;
}

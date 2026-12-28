import { create } from 'zustand';

/** A new record that could not be sent. Its id was chosen here, so sending it twice adds it once. */
export type Waiting = {
  id: string;
  path: string;
  body: object;
  /** What the user reads about it. */
  title: string;
  amount: number;
  date: string;
  /** Why the server did not accept it. It waits for the user to decide. */
  problem?: string;
};

/** Where it stays when the app closes. */
export type OutboxFile = {
  read: (userId: string) => Waiting[];
  /** Rejects when it cannot be written: then nothing was saved. */
  write: (userId: string, items: Waiting[]) => void;
};

type Failure = Error & { status?: number };

type Options = {
  file: OutboxFile;
  send: (item: Waiting) => Promise<unknown>;
  /** Some were sent: what is on screen is old. */
  onSent: () => void;
};

/** Passing problems of the server, or of having asked too much. The rest will always fail. */
const canRetry = (status: number) => status >= 500 || status === 408 || status === 429;

/** New records waiting for a connection, of one user at a time. */
export function createOutbox({ file, send, onSent }: Options) {
  const store = create<{ userId: string | null; items: Waiting[] }>(() => ({
    userId: null,
    items: [],
  }));
  let sending = false;

  function change(userId: string, update: (items: Waiting[]) => Waiting[]) {
    // Another user came in while something was being sent.
    const own = store.getState().userId === userId;
    const items = update(own ? store.getState().items : file.read(userId));
    file.write(userId, items);
    if (own) store.setState({ items });
  }

  return {
    store,

    open(userId: string | null) {
      if (store.getState().userId === userId) return;
      store.setState({ userId, items: userId ? file.read(userId) : [] });
    },

    add(item: Waiting) {
      const { userId } = store.getState();
      if (!userId) throw new Error('No hay una sesión abierta.');
      change(userId, (items) => [...items.filter(({ id }) => id !== item.id), item]);
    },

    discard(id: string) {
      const { userId } = store.getState();
      if (userId) change(userId, (items) => items.filter((item) => item.id !== id));
    },

    /** Of a user who no longer exists. */
    forget(userId: string) {
      change(userId, () => []);
    },

    /** Sends what is waiting, from the oldest. Safe to call at any time. */
    async sendAll() {
      const { userId, items } = store.getState();
      if (sending || !userId) return;
      sending = true;
      let sent = 0;
      try {
        for (const item of items) {
          if (item.problem) continue;
          if (store.getState().userId !== userId) break;
          // Discarded while the others were being sent.
          if (!store.getState().items.some(({ id }) => id === item.id)) continue;
          try {
            await send(item);
            change(userId, (left) => left.filter(({ id }) => id !== item.id));
            sent += 1;
          } catch (reason) {
            const { status, message } = reason as Failure;
            // Without a connection or a session, the others would fail too.
            if (status === undefined || status === 401) break;
            if (canRetry(status)) continue;
            change(userId, (all) =>
              all.map((one) => (one.id === item.id ? { ...one, problem: message } : one)),
            );
          }
        }
      } finally {
        sending = false;
      }
      if (sent > 0) onSent();
    },
  };
}

import { refreshAll } from '../queries/query-client';
import { RequestError, request } from '../request';
import { saveRecord } from '../save-record';
import { keepsOutbox, outboxFile } from './outbox-file';
import { createOutbox, type Waiting } from './outbox-queue';

export { keepsOutbox };

export const outbox = createOutbox({
  file: outboxFile,
  send: ({ path, body }) => request(path, { method: 'POST', body }),
  onSent: refreshAll,
});

/** What is waiting to be sent, from the oldest. */
export const useOutbox = () => outbox.store((state) => state.items);

type Told = Pick<Waiting, 'title' | 'amount' | 'date'>;

/**
 * Creates a record like `saveRecord`. Without a connection it stays on the phone and is sent later.
 * Returns whether it is waiting.
 */
export async function createOrKeep(path: string, id: string, input: object, told: Told) {
  try {
    await saveRecord(path, id, true, input);
    return false;
  } catch (reason) {
    const offline = reason instanceof RequestError && reason.status === undefined;
    if (!keepsOutbox || !offline) throw reason;
    try {
      outbox.add({ ...told, id, path, body: { ...input, id } });
    } catch {
      // Without space it was not saved: the form stays open and says why.
      throw reason;
    }
    return true;
  }
}

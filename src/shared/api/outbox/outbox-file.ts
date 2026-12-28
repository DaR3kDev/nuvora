import type { OutboxFile } from './outbox-queue';

/** Only on phones. A browser can be shared, so nothing stays in it. */
export const keepsOutbox = false;

export const outboxFile: OutboxFile = { read: () => [], write: () => {} };

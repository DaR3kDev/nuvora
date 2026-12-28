import { File, Paths } from 'expo-file-system';

import type { OutboxFile, Waiting } from './outbox-queue';

export const keepsOutbox = true;

// In the app's private storage. Not in the cache, which the phone empties when it needs space.
const fileOf = (userId: string) =>
  new File(Paths.document, `nuvora-outbox-${userId.replace(/[^\w-]/g, '_')}.json`);

export const outboxFile: OutboxFile = {
  read(userId) {
    try {
      const file = fileOf(userId);
      return file.exists ? (JSON.parse(file.textSync()) as Waiting[]) : [];
    } catch {
      return [];
    }
  },
  write(userId, items) {
    const file = fileOf(userId);
    if (items.length > 0) file.writeSync(JSON.stringify(items));
    else if (file.exists) file.delete();
  },
};

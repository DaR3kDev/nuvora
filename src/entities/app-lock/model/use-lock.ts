import { useLockStore } from './lock-store';

/** The lock of this user. Another person's lock on the same phone does not apply. */
export function useLock(userId: string | undefined) {
  const { settings, locked } = useLockStore();
  const applies =
    settings !== null &&
    userId !== undefined &&
    (settings.userId === null || settings.userId === userId);
  return { settings: applies ? settings : null, locked: applies && locked };
}

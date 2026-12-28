import { CryptoDigestAlgorithm, digestStringAsync, randomUUID } from 'expo-crypto';
import { create } from 'zustand';

import {
  deleteLock,
  readAttempts,
  readSettings,
  writeAttempts,
  writeSettings,
} from '../api/storage';
import { type Attempts, addFailure, isExhausted, noAttempts } from './attempts';
import type { LockSettings } from './settings';

type LockStore = {
  settings: LockSettings | null;
  /** Starts locked whenever there is a lock, so closing the app also locks it. */
  locked: boolean;
  attempts: Attempts;
};

const saved = readSettings();

export const useLockStore = create<LockStore>(() => ({
  settings: saved,
  locked: saved !== null,
  attempts: readAttempts(),
}));

const digest = (pin: string, salt: string) =>
  digestStringAsync(CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);

function setAttempts(attempts: Attempts) {
  writeAttempts(attempts);
  useLockStore.setState({ attempts });
}

export const lock = () => useLockStore.setState({ locked: true });

export function unlock() {
  if (useLockStore.getState().attempts.failures > 0) setAttempts(noAttempts);
  useLockStore.setState({ locked: false });
}

/** Whether the PIN is right. Wrong ones count towards the wait, wherever they are typed. */
export async function checkPin(pin: string) {
  const { settings, attempts } = useLockStore.getState();
  if (!settings || isExhausted(attempts) || Date.now() < attempts.blockedUntil) return false;
  // Counted before checking, so closing the app halfway does not give free attempts.
  setAttempts(addFailure(attempts, Date.now()));
  const right = (await digest(pin, settings.salt)) === settings.hash;
  if (right) setAttempts(noAttempts);
  return right;
}

function save(settings: LockSettings) {
  writeSettings(settings);
  useLockStore.setState({ settings });
}

/** Turns the lock on, or changes the PIN and keeps the other settings. */
export async function setPin(userId: string, pin: string) {
  const salt = randomUUID();
  const hash = await digest(pin, salt);
  const current = useLockStore.getState().settings;
  const kept = current?.userId === userId ? current : { biometrics: false, delay: 1 as const };
  save({ biometrics: kept.biometrics, delay: kept.delay, userId, salt, hash });
  setAttempts(noAttempts);
  // Any lock that belonged to someone else ended with this one.
  useLockStore.setState({ locked: false });
}

export function updateLock(changes: Partial<Pick<LockSettings, 'biometrics' | 'delay'>>) {
  const { settings } = useLockStore.getState();
  if (settings) save({ ...settings, ...changes });
}

export async function removeLock() {
  await deleteLock();
  useLockStore.setState({ settings: null, locked: false, attempts: noAttempts });
}

import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import * as z from 'zod';

import { canNotify, showUpdate } from '~/shared/notifications';
import { savedValue } from '~/shared/secure-storage';

import { installedVersion } from '../model/installed-version';
import { isNewer } from '../model/release';
import { shouldAnnounce } from '../model/when-to-announce';
import { canUpdate } from './installer';
import { askLatest } from './latest';

const TASK = 'nuvora.look-for-update';
/** In minutes. Android chooses the moment, and saves battery by waiting for a good one. */
const EVERY = 6 * 60;

const announced = savedValue(
  'nuvora.update-announced',
  z.object({ version: z.string(), at: z.number() }),
);

function lastAnnounced() {
  try {
    return announced.read();
  } catch {
    return null;
  }
}

async function announceUpdate() {
  if (!(await canNotify())) return;
  const { version } = await askLatest();
  const now = new Date();
  if (!isNewer(version, installedVersion) || !shouldAnnounce(version, lastAnnounced(), now)) return;
  await showUpdate({
    title: `Ya salió Nuvora ${version}`,
    body: 'Toca para ver qué trae e instalarla. Tus datos se quedan como están.',
    face: 'party',
    path: 'update',
  });
  announced.write({ version, at: now.getTime() });
}

/**
 * What to do when Android wakes up the app without showing it. It has to be known as soon as the
 * code starts: see `index.ts`.
 */
export function defineUpdateTask() {
  TaskManager.defineTask(TASK, async () => {
    try {
      await announceUpdate();
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

/** Looks for versions with the app closed, or stops doing it. */
export async function watchUpdates(on: boolean) {
  if (!canUpdate) return;
  const watching = await TaskManager.isTaskRegisteredAsync(TASK);
  if (on && !watching) await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: EVERY });
  if (!on && watching) await BackgroundTask.unregisterTaskAsync(TASK);
}

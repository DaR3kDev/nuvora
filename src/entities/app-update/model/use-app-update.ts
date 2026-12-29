import Constants from 'expo-constants';
import { create } from 'zustand';

import {
  canUpdate,
  deleteDownloads,
  download,
  isDownloaded,
  openInstaller,
} from '../api/installer';
import { isNewer, latestUrl, type Release, toRelease } from './release';

export const installedVersion = Constants.expoConfig?.version ?? '0.0.0';

type State = {
  /** The one to install, if there is any newer than this app. */
  release: Release | null;
  checking: boolean;
  /** When GitHub last answered. */
  checkedAt: number | null;
  /** How much has arrived, from 0 to 100, while it does. */
  percent: number | null;
  error: string | null;
  /** The version that the person left for later. Until the app opens again. */
  postponed: string | null;
};

// Not a query: saving anything refreshes them all, and GitHub accepts few questions an hour.
export const useAppUpdate = create<State>(() => ({
  release: null,
  checking: false,
  checkedAt: null,
  percent: null,
  error: null,
  postponed: null,
}));
const { getState, setState } = useAppUpdate;

const HOUR = 3_600_000;
const EVERY = 6 * HOUR;
const LONGEST_WAIT = 15_000;

async function askLatest() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LONGEST_WAIT);
  try {
    const response = await fetch(latestUrl, {
      headers: { Accept: 'application/vnd.github+json' },
      credentials: 'omit',
      signal: controller.signal,
    });
    const release = response.ok ? toRelease(await response.json()) : null;
    if (!release) throw new Error('GitHub did not answer with a version.');
    return release;
  } finally {
    clearTimeout(timer);
  }
}

/** Looks for a newer version. By itself, once in a while; when the person asks, always. */
export async function checkForUpdate({ now = false } = {}) {
  const { checking, checkedAt, percent } = getState();
  if (!canUpdate || checking || percent !== null) return;
  if (!now && checkedAt !== null && Date.now() - checkedAt < EVERY) return;
  setState({ checking: true, error: null });
  try {
    const latest = await askLatest();
    const release = isNewer(latest.version, installedVersion) ? latest : null;
    // Once it is installed, its file only takes up space.
    if (!release) deleteDownloads();
    setState({ release, checkedAt: Date.now() });
  } catch {
    setState({ error: 'No se pudo buscar una versión nueva. Revisa tu red e inténtalo de nuevo.' });
  }
  setState({ checking: false });
}

let running: AbortController | null = null;

/** Downloads it, if it is not on the phone yet, and leaves the person in Android's installer. */
export async function installUpdate() {
  const { release, percent } = getState();
  if (!release || percent !== null) return;
  const controller = new AbortController();
  running = controller;
  if (!isDownloaded(release)) setState({ percent: 0 });
  setState({ error: null });
  try {
    await download(release, {
      signal: controller.signal,
      onPercent: (value) => {
        // It is told many times a second.
        if (running === controller && getState().percent !== value) setState({ percent: value });
      },
    });
  } catch {
    const error = 'La descarga se cortó. Revisa tu red y el espacio libre, e inténtalo de nuevo.';
    setState({ percent: null, error: controller.signal.aborted ? null : error });
    return;
  }
  running = null;
  setState({ percent: null });
  try {
    await openInstaller(release);
  } catch {
    setState({ error: 'Tu teléfono no pudo abrir el instalador. Inténtalo de nuevo.' });
  }
}

export const cancelDownload = () => running?.abort();

export const postponeUpdate = () =>
  setState(({ release }) => ({ postponed: release?.version ?? null }));

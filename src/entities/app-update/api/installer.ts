import type { Release } from '../model/release';

/** Only Android lets an app install its next version. See `installer.android.ts`. */
export const canUpdate = false;

export type DownloadOptions = { signal: AbortSignal; onPercent: (percent: number) => void };

export async function download(_release: Release, _options: DownloadOptions) {}
export async function openInstaller(_release: Release) {}
export const isDownloaded = (_release: Release) => false;
export function deleteDownloads() {}

import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Directory, File, Paths } from 'expo-file-system';

import type { Release } from '../model/release';
import type { DownloadOptions } from './installer';

/** Expo Go would install Nuvora next to it, not update itself. */
export const canUpdate = Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

const APK_TYPE = 'application/vnd.android.package-archive';

// In the app's private storage, which Android empties when it needs space.
const folder = () => new Directory(Paths.cache, 'update');
const apkOf = ({ version }: Release) => new File(folder(), `Nuvora-${version}.apk`);

/** Complete: one that was cut halfway weighs less. */
export function isDownloaded(release: Release) {
  const apk = apkOf(release);
  return apk.exists && apk.size === release.size;
}

export async function download(release: Release, { signal, onPercent }: DownloadOptions) {
  if (isDownloaded(release)) return;
  deleteDownloads();
  folder().create({ intermediates: true });
  await File.downloadFileAsync(release.url, apkOf(release), {
    signal,
    onProgress: ({ bytesWritten }) =>
      onPercent(Math.min(100, Math.floor((bytesWritten / release.size) * 100))),
  });
  if (!isDownloaded(release)) throw new Error('The file is not complete.');
}

/**
 * Android asks the person, and only accepts a file with the same signature as the app that is
 * installed. It may read this file and nothing else of Nuvora.
 */
export const openInstaller = (release: Release) => apkOf(release).preview({ mimeType: APK_TYPE });

export function deleteDownloads() {
  try {
    folder().delete();
  } catch {
    // There was none.
  }
}

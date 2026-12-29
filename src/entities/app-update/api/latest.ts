import { latestUrl, toRelease } from '../model/release';

const LONGEST_WAIT = 15_000;

export async function askLatest() {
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

import * as z from 'zod';

/** Where each version is published. Nothing is downloaded from anywhere else. */
export const releasesUrl = 'https://github.com/DaR3kDev/nuvora/releases';
export const latestUrl = 'https://api.github.com/repos/DaR3kDev/nuvora/releases/latest';
const APK = 'Nuvora.apk';

const answerSchema = z.object({
  tag_name: z.string().regex(/^v\d+\.\d+\.\d+$/),
  body: z.string().nullable(),
  assets: z.array(
    z.object({ name: z.string(), size: z.int().positive(), browser_download_url: z.string() }),
  ),
});

export type Release = {
  version: string;
  /** In bytes. */
  size: number;
  url: string;
  /** What it brings, as `CHANGELOG.md` tells it. */
  notes: string[];
};

/** The list that `.github/release.sh` writes under "Novedades". */
function notesOf(body: string) {
  const [, news = ''] = body.replaceAll('\r', '').split('\n## Novedades\n');
  return news
    .split('\n---\n')[0]
    .split(/^- /m)
    .slice(1)
    .map((note) => note.replace(/\s+/g, ' ').trim());
}

/** What GitHub answers, or `null` if it has no app to install. */
export function toRelease(answer: unknown): Release | null {
  const { success, data } = answerSchema.safeParse(answer);
  if (!success) return null;
  const version = data.tag_name.slice(1);
  const apk = data.assets.find(({ name }) => name === APK);
  if (apk?.browser_download_url !== `${releasesUrl}/download/v${version}/${APK}`) return null;
  return {
    version,
    size: apk.size,
    url: apk.browser_download_url,
    notes: notesOf(data.body ?? ''),
  };
}

/** By number: 2.10.0 comes after 2.9.0. */
export function isNewer(version: string, installed: string) {
  const [a, b] = [version, installed].map((text) => text.split('.').map(Number));
  const at = a.findIndex((part, index) => part !== b[index]);
  return at !== -1 && a[at] > b[at];
}

/** 116774843 → "117 MB" */
export const formatSize = (bytes: number) => `${Math.max(1, Math.round(bytes / 1_000_000))} MB`;

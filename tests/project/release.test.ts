import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { formatSize, isNewer, releasesUrl, toRelease } from '~/entities/app-update/model/release';
import app from '../../app.json';

const answer = (changes: object = {}) => ({
  tag_name: 'v2.1.0',
  body: 'Hola\n\n## Novedades\n\n- Una cosa\n  en dos líneas.\n- Otra - con guion.\n\n---\n\n- Fuera',
  assets: [
    {
      name: 'Nuvora.apk',
      size: 116_774_843,
      browser_download_url: `${releasesUrl}/download/v2.1.0/Nuvora.apk`,
    },
  ],
  ...changes,
});

test('reads a version and what it brings', () => {
  assert.deepEqual(toRelease(answer()), {
    version: '2.1.0',
    size: 116_774_843,
    url: `${releasesUrl}/download/v2.1.0/Nuvora.apk`,
    notes: ['Una cosa en dos líneas.', 'Otra - con guion.'],
  });
  assert.equal(formatSize(116_774_843), '117 MB');
});

test('never offers something that is not an app of Nuvora', () => {
  const [apk] = answer().assets;
  const from = (url: string) => answer({ assets: [{ ...apk, browser_download_url: url }] });
  assert.equal(toRelease(from('https://example.com/Nuvora.apk')), null);
  assert.equal(toRelease(from(`${releasesUrl}/download/v1.0.0/Nuvora.apk`)), null);
  // Its page can exist some seconds before its file.
  assert.equal(toRelease(answer({ assets: [] })), null);
  assert.equal(toRelease(answer({ tag_name: 'v2.1.0-beta' })), null);
  assert.equal(toRelease({ message: 'API rate limit exceeded' }), null);
});

test('compares versions by number', () => {
  assert.equal(isNewer('2.10.0', '2.9.9'), true);
  assert.equal(isNewer('3.0.0', '2.9.9'), true);
  assert.equal(isNewer('2.1.0', '2.1.0'), false);
  assert.equal(isNewer('2.0.9', '2.1.0'), false);
});

test('understands the page that is published with each version', (context) => {
  let body: string;
  try {
    body = execFileSync('sh', ['.github/release.sh', app.expo.version], { encoding: 'utf8' });
  } catch (error) {
    // Windows only has `sh` in the terminal of Git. The CI always does.
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return context.skip('There is no sh');
  }
  assert.ok((toRelease(answer({ body }))?.notes.length ?? 0) > 0);
});

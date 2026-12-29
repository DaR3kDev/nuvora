import { test } from 'node:test';

import { formatSize, isNewer, releasesUrl, toRelease } from '~/entities/app-update/model/release';
import { shouldAnnounce } from '~/entities/app-update/model/when-to-announce';

import { expect } from '../support/expect';

test('announces a version once a day, and never at night', () => {
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour);
  const last = { version: '2.3.0', at: at(29, 10).getTime() };
  expect(shouldAnnounce('2.3.0', null, at(29, 10))).toBe(true);
  expect(shouldAnnounce('2.3.0', null, at(29, 3))).toBe(false);
  expect(shouldAnnounce('2.3.0', null, at(29, 21))).toBe(false);
  expect(shouldAnnounce('2.3.0', last, at(29, 16))).toBe(false);
  expect(shouldAnnounce('2.3.0', last, at(30, 9))).toBe(true);
  expect(shouldAnnounce('2.3.1', last, at(29, 16))).toBe(true);
});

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
  expect(toRelease(answer())).toEqual({
    version: '2.1.0',
    size: 116_774_843,
    url: `${releasesUrl}/download/v2.1.0/Nuvora.apk`,
    notes: ['Una cosa en dos líneas.', 'Otra - con guion.'],
  });
  expect(formatSize(116_774_843)).toBe('117 MB');
});

test('never offers something that is not an app of Nuvora', () => {
  const [apk] = answer().assets;
  const from = (url: string) => answer({ assets: [{ ...apk, browser_download_url: url }] });
  expect(toRelease(from('https://example.com/Nuvora.apk'))).toBe(null);
  expect(toRelease(from(`${releasesUrl}/download/v1.0.0/Nuvora.apk`))).toBe(null);
  // Its page can exist some seconds before its file.
  expect(toRelease(answer({ assets: [] }))).toBe(null);
  expect(toRelease(answer({ tag_name: 'v2.1.0-beta' }))).toBe(null);
  expect(toRelease({ message: 'API rate limit exceeded' })).toBe(null);
});

test('compares versions by number', () => {
  expect(isNewer('2.10.0', '2.9.9')).toBe(true);
  expect(isNewer('3.0.0', '2.9.9')).toBe(true);
  expect(isNewer('2.1.0', '2.1.0')).toBe(false);
  expect(isNewer('2.0.9', '2.1.0')).toBe(false);
});

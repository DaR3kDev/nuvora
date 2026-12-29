import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { releasesUrl, toRelease } from '~/entities/app-update/model/release';
import app from '../../app.json';
import { expect } from '../support/expect';

test('understands the page that is published with each version', (context) => {
  const { version } = app.expo;
  let body: string;
  try {
    body = execFileSync('sh', ['.github/release.sh', version], { encoding: 'utf8' });
  } catch (error) {
    // Windows only has `sh` in the terminal of Git. The CI always does.
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return context.skip('There is no sh');
  }
  const url = `${releasesUrl}/download/v${version}/Nuvora.apk`;
  const assets = [{ name: 'Nuvora.apk', size: 1, browser_download_url: url }];
  const release = toRelease({ tag_name: `v${version}`, body, assets });
  expect((release?.notes.length ?? 0) > 0).toBe(true);
});

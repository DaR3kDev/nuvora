import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

import { expect } from '../support/expect';

/** Each layer only imports from those before it. See "Estructura" in docs/desarrollo.md. */
const layers = ['shared', 'entities', 'features', 'widgets', 'pages', 'navigation'];
/** More than these in one folder is a sign that it needs another inside. */
const MAX_FILES = 12;

const slashes = (path: string) => path.replaceAll('\\', '/');
const files = globSync('src/**/*.{ts,tsx}').map(slashes);

const endings = ['', '.ts', '.tsx', '.native.ts', '.native.tsx', '/index.ts', '/index.tsx'];
const isFile = (path: string) => existsSync(path) && statSync(path).isFile();

function importsOf(file: string) {
  const code = readFileSync(file, 'utf8');
  return [...code.matchAll(/(?:from|import)\s*\(?\s*'((?:~\/|\.)[^']+)'/g)].flatMap(([, path]) => {
    const base = path.startsWith('~/')
      ? `src/${path.slice(2)}`
      : slashes(join(dirname(file), path));
    return endings.map((ending) => base + ending).find(isFile) ?? [];
  });
}

test('each layer imports only from the ones below, and through their index', () => {
  const problems = files.flatMap((file) => {
    const [, layer, slice] = file.split('/');
    if (!layers.includes(layer)) return [];
    return importsOf(file).flatMap((target) => {
      const [, toLayer, toSlice, ...inside] = target.split('/');
      if (!layers.includes(toLayer)) return toLayer === 'server' ? [`${file} → ${target}`] : [];
      if (layer === toLayer && (slice === toSlice || layer === 'shared')) return [];
      const below = layers.indexOf(toLayer) < layers.indexOf(layer);
      // Two entities can know each other through a file that says for whom it is.
      const shared = layer === 'entities' && inside[0] === '@x' && inside[1] === `${slice}.ts`;
      const open = toLayer === 'shared' || inside[0]?.startsWith('index.');
      return (below && open) || (layer === toLayer && shared) || layer === 'navigation'
        ? []
        : [`${file} → ${target}`];
    });
  });
  expect(problems).toEqual([]);
});

test('no folder is crowded', () => {
  const counts = new Map<string, number>();
  for (const file of files) counts.set(dirname(file), (counts.get(dirname(file)) ?? 0) + 1);
  expect([...counts].filter(([, total]) => total > MAX_FILES)).toEqual([]);
});

test('each test is in the same place as what it tests', () => {
  const lost = globSync('tests/**/*.test.ts')
    .map(slashes)
    .filter((file) => !file.startsWith('tests/project/'))
    .filter((file) => {
      const place = file.replace(/^tests/, 'src').replace(/\.test\.ts$/, '');
      const [, layer, name] = place.split('/');
      const places = layer === 'shared' ? [`src/shared/lib/${name}`, `src/shared/api/${name}`] : [];
      return ![place, ...places].some((path) => existsSync(path) || existsSync(`${path}.ts`));
    });
  // These are about several files at once: the limits of who signs in, all the routes, and the
  // reports with each other.
  expect(lost.sort()).toEqual([
    'tests/server/auth/attempts.test.ts',
    'tests/server/http/routes.test.ts',
    'tests/server/reports/months.test.ts',
  ]);
});

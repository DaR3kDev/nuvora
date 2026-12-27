// Bun joins the TypeScript and Node runs it: libSQL's driver for local files fails now and then in Bun.
import { spawnSync } from 'node:child_process';
import { globSync, rmSync } from 'node:fs';

const outdir = '.expo/tests';
rmSync(outdir, { recursive: true, force: true });

const run = (command, args) => {
  const { status, error } = spawnSync(command, args, { stdio: 'inherit' });
  if (error) console.error(error.message);
  if (status !== 0) process.exit(status ?? 1);
};

const tests = globSync('tests/*.test.ts');
run('bun', [
  'build',
  ...tests,
  '--target=node',
  '--packages=external',
  '--entry-naming=[name].mjs',
  `--outdir=${outdir}`,
]);
run('node', ['--test', `${outdir}/*.mjs`]);

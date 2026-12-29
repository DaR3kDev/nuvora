// Runs every test, or one group: `bun run test rules`.
// Bun joins the TypeScript and Node runs it: libSQL's driver for local files fails now and then in Bun.
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const outdir = '.expo/tests';
const group = process.argv[2] ?? '**';
rmSync(outdir, { recursive: true, force: true });

const run = (command, args) => {
  const { status, error } = spawnSync(command, args, { stdio: 'inherit' });
  if (error) console.error(error.message);
  if (status !== 0) process.exit(status ?? 1);
};

run('bun', ['tests/build.mjs', outdir]);
run('node', ['--test', `${outdir}/${group}/**/*.test.mjs`]);

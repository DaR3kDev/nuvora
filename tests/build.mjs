import { globSync } from 'node:fs';

/** Joins each test with the code it uses, in the folder it receives. Run by `run.mjs`. */
const { success, logs } = await Bun.build({
  entrypoints: globSync('tests/**/*.test.ts'),
  target: 'node',
  packages: 'external',
  root: 'tests',
  naming: '[dir]/[name].mjs',
  outdir: process.argv[2],
  plugins: [
    {
      // What an index shares from screens and requests needs a phone or a browser. The tests are
      // about the rules, so they receive the rest.
      name: 'only-rules',
      setup(build) {
        build.onLoad(
          { filter: /[\\/]src[\\/](entities|shared)[\\/].*index\.ts$/ },
          async (file) => {
            const code = await Bun.file(file.path).text();
            const screens = /export (type )?\{[^}]*\} from '\.\/(ui|api|use-)[^']*';/g;
            return { contents: code.replace(screens, ''), loader: 'ts' };
          },
        );
      },
    },
  ],
});
if (!success) {
  console.error(...logs);
  process.exit(1);
}

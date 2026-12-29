import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

import app from '../../app.json';
import { widgetFiles } from '../../plugins/widget-files';
import withWidgetPreviews, { colors, escaped } from '../../plugins/with-widget-previews';
import withWidgetsOffLockScreen from '../../plugins/with-widgets-off-lock-screen';

// The real one, so that an update of expo-widgets that changes its files is noticed here.
const withAndroidWidgetFiles = createRequire(import.meta.url)(
  'expo-widgets/plugin/build/android/withAndroidWidgetFiles',
).default;

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nuvora-widgets-'));
after(() => fs.rmSync(root, { recursive: true, force: true }));

const files = widgetFiles(app.expo as never);
const widgets = (app.expo.plugins as [string, { widgets: { name: string }[] }][]).find(
  ([name]) => name === 'expo-widgets',
)?.[1].widgets;

/** Writes the Android files like a build does. `spoil` runs in between, on what expo-widgets wrote. */
async function build(folder: string, spoil?: (res: string) => void, plugins = app.expo.plugins) {
  const project = path.join(root, folder);
  const res = path.join(project, 'app/src/main/res');
  // biome-ignore lint/suspicious/noExplicitAny: only what the plugins read
  let config: any = { ...app.expo, plugins };
  config = withWidgetsOffLockScreen(config);
  config = withWidgetPreviews(config);
  // The last plugin writes its files first.
  if (spoil) {
    const { withDangerousMod } = createRequire(import.meta.url)('expo/config-plugins');
    config = withDangerousMod(config, [
      'android',
      (config: unknown) => {
        spoil(res);
        return config;
      },
    ]);
  }
  config = withAndroidWidgetFiles(config, widgets);
  await config.mods.android.dangerous({
    ...config,
    modRequest: { platformProjectRoot: project, projectRoot: project, platform: 'android' },
  });
  return (file: string) => fs.readFileSync(path.join(res, file), 'utf8');
}

test('keeps every widget off the lock screen and shows its preview', async () => {
  const read = await build('whole');
  assert.equal(files.length, widgets?.length);
  for (const { file } of files) {
    const info = read(`xml/${file}_info.xml`);
    assert.match(info, /android:widgetCategory="home_screen\|not_keyguard"/);
    assert.ok(info.includes(`android:previewLayout="@layout/${file}_preview"`));
    assert.match(read(`layout/${file}_preview.xml`), /^<\?xml/);
  }
});

test('stops the build if a single widget could reach the lock screen', async () => {
  const last = files[files.length - 1];
  const spoil = (res: string) => {
    const info = path.join(res, `xml/${last.file}_info.xml`);
    const xml = fs.readFileSync(info, 'utf8');
    fs.writeFileSync(info, xml.replace('"home_screen"', '"home_screen|keyguard"'));
  };
  await assert.rejects(build('spoiled', spoil), new RegExp(`${last.name} could reach`));
});

test('stops the build if a widget has no preview', async () => {
  const plugins = [['expo-widgets', { widgets: [{ name: 'NuvoraUnknown' }] }]];
  await assert.rejects(
    build(
      'unknown',
      (res) =>
        fs.writeFileSync(
          path.join(res, 'xml/nuvora_unknown_info.xml'),
          'android:widgetCategory="home_screen"',
        ),
      plugins as never,
    ),
    /NuvoraUnknown has no preview/,
  );
});

test('accepts any text in a preview', () => {
  assert.equal(escaped('Pan & "té" <1'), 'Pan &amp; &quot;té&quot; &lt;1');
  assert.equal(escaped("@D'Onofrio"), "\\@D\\'Onofrio");
});

test('the widgets, the app and the previews use the same colors', () => {
  const known = Object.values(colors);
  for (const file of ['content-layout', 'quick-actions-layout', 'widget-previews']) {
    const code = fs.readFileSync(`src/widgets/home-screen/ui/${file}.tsx`, 'utf8');
    const used = code.match(/#[0-9A-Fa-f]{6}/g) ?? [];
    assert.ok(used.length > 0, file);
    for (const color of new Set(used)) assert.ok(known.includes(color), `${color} in ${file}`);
  }
});

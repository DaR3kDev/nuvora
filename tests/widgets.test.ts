import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

import app from '../app.json';
import { widgetFiles } from '../plugins/widget-files';
import withWidgetPreviews, { colors, escaped } from '../plugins/with-widget-previews';
import withWidgetsOffLockScreen from '../plugins/with-widgets-off-lock-screen';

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

const {
  balanceContent,
  expensesContent,
  favoritesContent,
  goalsContent,
  paymentsContent,
  salaryContent,
} = await import('~/widgets/home-screen/model/content');
const time = Date.UTC(2026, 11, 28, 15);
const today = '2026-12-28';

test('lists what has to be paid by date, and marks what is late', () => {
  const content = paymentsContent(
    {
      recurring: [
        { type: 'expense', active: true, note: 'Arriendo', amount: 900_000, date: '2027-01-05' },
        { type: 'expense', active: false, note: 'Pausado', amount: 1, date: '2026-12-29' },
        { type: 'income', active: true, note: 'Salario', amount: 1, date: '2026-12-30' },
      ],
      debts: [
        {
          id: 'a',
          kind: 'owe',
          person: 'Ana',
          amount: 50_000,
          paid: 20_000,
          dueDate: '2026-12-20',
        },
        { id: 'b', kind: 'lent', person: 'Carlos', amount: 1, paid: 0, dueDate: '2026-12-30' },
        { id: 'c', kind: 'owe', person: 'Pagada', amount: 5, paid: 5, dueDate: '2026-12-30' },
      ],
      accounts: [
        { id: 'v', type: 'card', name: 'Visa', balance: -10, paymentDay: 2, archived: false },
        { id: 'w', type: 'card', name: 'Al día', balance: 0, paymentDay: 2, archived: false },
      ],
    } as never,
    today,
    time,
  );
  assert.deepEqual(
    content.lines.map(({ name, hint, warns }) => [name, hint, warns]),
    [
      ['Ana', 'Venció el domingo 20 de diciembre', true],
      ['Visa', 'Sábado 2 de enero', false],
      ['Arriendo', 'Martes 5 de enero', false],
    ],
  );
  assert.match(content.lines[0].detail, /30\.000/);
});

test('a card that is paid today is still in the list', () => {
  const card = { id: 'v', type: 'card', name: 'Visa', balance: -10, paymentDay: 28 };
  const { lines } = paymentsContent(
    { recurring: [], debts: [], accounts: [{ ...card, archived: false }] } as never,
    today,
    time,
  );
  assert.equal(lines[0].hint, 'Lunes 28 de diciembre');
});

test('says what is left of a budget, and compares what is free only if something is kept', () => {
  const summary = {
    balance: 1000,
    reserved: 250,
    expense: 150,
    expensesByCategory: [
      { id: 'm', name: 'Mercado', total: 120 },
      { id: 't', name: 'Transporte', total: 30 },
    ],
  };
  const budgets = [{ id: 'm', name: 'Mercado', limit: 100, spent: 120 }];
  const [market, transport] = expensesContent(summary as never, budgets, '2026-12', time).lines;
  assert.equal(market.warns, true);
  assert.equal(transport.percent, null);
  assert.equal(balanceContent(summary as never, [], time).share?.percent, 75);
  assert.equal(balanceContent({ ...summary, reserved: 0 } as never, [], time).share, null);
});

test('no amount reaches a widget while they are hidden', () => {
  const amount = 777_777;
  const summary = {
    balance: amount * 3,
    reserved: amount,
    expense: amount,
    expensesByCategory: [{ id: 'm', name: 'Mercado', total: amount }],
  } as never;
  const pockets = [
    { id: 'p', name: 'Viaje', balance: amount, goalAmount: amount * 2, status: 'active' },
  ] as never;
  const budgets = [{ id: 'm', name: 'Mercado', limit: amount * 2, spent: amount }];
  const dues = {
    recurring: [{ type: 'expense', active: true, note: 'Arriendo', amount, date: today }],
    debts: [{ id: 'a', kind: 'owe', person: 'Ana', amount, paid: 0, dueDate: today }],
    accounts: [],
  } as never;
  const part = { name: 'Necesidades', kind: 'spend', assigned: amount * 2, used: amount };
  const salary = { plan: {}, total: amount * 2, parts: [part] } as never;
  const all = (money?: () => string) => [
    balanceContent(summary, pockets, time, money),
    paymentsContent(dues, today, time, money),
    expensesContent(summary, budgets, '2026-12', time, money),
    salaryContent(salary, '2026-12', time, money),
    goalsContent(pockets, time, money),
    favoritesContent(pockets, ['p'], time, money),
  ];
  const written = /\$/;
  for (const content of all()) assert.match(JSON.stringify(content), written);
  for (const content of all(() => '•••')) {
    assert.doesNotMatch(JSON.stringify(content), written);
    assert.ok(content.lines.length > 0);
  }
});

// Writes the icons of the app from the ones of the web, so both have the same: node android-app/icons.mjs
// They are from Tabler Icons, with the MIT license.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

const others = {
  transactions: 'IconListDetails',
  search: 'IconSearch',
  back: 'IconArrowLeft',
  before: 'IconChevronLeft',
  after: 'IconChevronRight',
  plus: 'IconPlus',
  minus: 'IconMinus',
  exchange: 'IconArrowsExchange',
  edit: 'IconPencil',
  trash: 'IconTrash',
  calendar: 'IconCalendar',
  home: 'IconHome',
  pocket: 'IconPigMoney',
  wallet: 'IconWallet',
  cash: 'IconCash',
  bank: 'IconBuildingBank',
  card: 'IconCreditCard',
  savings: 'IconPigMoney',
  signout: 'IconLogout',
  clear: 'IconX',
  check: 'IconCheck',
  open: 'IconChevronDown',
  close: 'IconChevronUp',
  budget: 'IconTarget',
  debt: 'IconHeartHandshake',
  repeat: 'IconRepeat',
  salary: 'IconChartPie',
  compare: 'IconChartBar',
  category: 'IconTags',
  report: 'IconReportMoney',
  help: 'IconHelpCircle',
  palette: 'IconPalette',
  bell: 'IconBell',
  widget: 'IconAppWindow',
  update: 'IconDeviceMobileDown',
  lock: 'IconLock',
  key: 'IconKey',
  rescue: 'IconLifebuoy',
  devices: 'IconDevices',
  import: 'IconFileImport',
  download: 'IconDownload',
  show: 'IconEye',
  hide: 'IconEyeOff',
  fingerprint: 'IconFingerprint',
  erase: 'IconKeyboardBackspace',
};

const looksOf = (path) =>
  Object.fromEntries(
    [...read(path).matchAll(/^ {2}(\w+): \{ label: '(.*?)', .*icon: \(\) => (Icon\w+) \}/gm)].map(
      ([, name, label, icon]) => [name, { label, icon }],
    ),
  );
const categories = looksOf('src/entities/category/ui/category-symbol.tsx');
const pockets = looksOf('src/entities/pocket/ui/pocket-look.tsx');

const resource = (icon) =>
  `ic${icon.slice(4).replace(/[A-Z]|\d+/g, (part) => `_${part.toLowerCase()}`)}`;

mkdirSync(new URL('android-app/app/src/main/res/drawable/', root), { recursive: true });
for (const icon of new Set([
  ...[...Object.values(categories), ...Object.values(pockets)].map(({ icon }) => icon),
  ...Object.values(others),
])) {
  const source = read(`node_modules/@tabler/icons-react-native/dist/esm/icons/${icon}.mjs`);
  const paths = [...source.matchAll(/\["(\w+)", \{ "d": "([^"]+)"/g)].map((match) => match[2]);
  const shapes = source.match(/\["(path|circle|rect|line|polyline|ellipse)",/g).length;
  if (paths.length !== shapes) throw new Error(`${icon} has something that is not a path`);
  const drawn = paths.map(
    (path) => `    <path
        android:pathData="${path}"
        android:strokeColor="#FF000000"
        android:strokeLineCap="round"
        android:strokeLineJoin="round"
        android:strokeWidth="?attr/iconLine" />`,
  );
  writeFileSync(
    new URL(`android-app/app/src/main/res/drawable/${resource(icon)}.xml`, root),
    `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
${drawn.join('\n')}
</vector>
`,
  );
}

const list = (looks) =>
  Object.entries(looks)
    .map(
      ([name, { label, icon }]) =>
        `    "${name}" to SavedIcon("${label}", R.drawable.${resource(icon)}),`,
    )
    .join('\n');

const capital = (name) => name[0].toUpperCase() + name.slice(1);
writeFileSync(
  new URL('android-app/app/src/main/kotlin/com/dar3kdev/nuvora/ui/Icons.kt', root),
  `package com.dar3kdev.nuvora.ui

import com.dar3kdev.nuvora.R

// Written by \`android-app/icons.mjs\`: change it there.

object Icons {
${Object.entries(others)
  .map(([name, icon]) => `    val ${capital(name)} = R.drawable.${resource(icon)}`)
  .join('\n')}
}

class SavedIcon(val label: String, val icon: Int)

/** By the name that is saved. The most common ones go first. */
val categoryIcons = mapOf(
${list(categories)}
)

val pocketIcons = mapOf(
${list(pockets)}
)

/** One from a newer version of the app is not known here yet. */
fun categoryIcon(name: String): Int = (categoryIcons[name] ?: categoryIcons.getValue("other")).icon
`,
);
console.log(Object.keys(categories).length, 'categorías,', Object.keys(pockets).length, 'cajitas');

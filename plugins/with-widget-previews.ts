import fs from 'node:fs';
import path from 'node:path';
import { type ConfigPlugin, withDangerousMod } from 'expo/config-plugins';

type Line = { name: string; detail: string; percent?: number };
type Preview = { title: string; amount?: string; note?: string; lines: Line[] };

const note = 'Datos de ejemplo';

/** Invented figures: the list of widgets is shown before anyone signs in. */
const previews: Record<string, Preview> = {
  nuvora_balance: {
    title: 'Saldo disponible',
    amount: '$ 1.250.000',
    note,
    lines: [{ name: 'Viaje', detail: '$ 400.000' }],
  },
  nuvora_salary: {
    title: 'Reparto del salario',
    note,
    lines: [
      { name: 'Necesidades: $ 1.000.000 al mes', detail: 'Quedan $ 380.000', percent: 62 },
      { name: 'Ahorro: $ 400.000 al mes', detail: 'Faltan $ 100.000', percent: 75 },
    ],
  },
  nuvora_expenses: {
    title: 'Gastos del mes',
    amount: '$ 820.000',
    note,
    lines: [
      { name: 'Mercado', detail: '$ 430.000' },
      { name: 'Transporte', detail: '$ 190.000' },
    ],
  },
  nuvora_goals: {
    title: 'Metas de ahorro',
    note,
    lines: [
      { name: 'Viaje', detail: '40 % de $ 1.000.000', percent: 40 },
      { name: 'Moto', detail: '75 % de $ 6.000.000', percent: 75 },
    ],
  },
  nuvora_favorites: {
    title: 'Cajitas favoritas',
    note,
    lines: [{ name: 'Viaje', detail: '$ 400.000' }],
  },
};

const text = (value: string, size: number, color: string, bold = false) => `
  <TextView android:layout_width="match_parent" android:layout_height="wrap_content"
    android:maxLines="1" android:ellipsize="end" android:textSize="${size}sp"
    android:textColor="${color}"${bold ? ' android:textStyle="bold"' : ''} android:text="${value}" />`;

const progress = (percent: number) => `
  <ProgressBar style="@android:style/Widget.ProgressBar.Horizontal"
    android:layout_width="match_parent" android:layout_height="4dp"
    android:layout_marginTop="4dp" android:layout_marginBottom="4dp" android:max="100"
    android:progress="${percent}" android:progressTint="#B99FFF"
    android:progressBackgroundTint="#5B43A6" />`;

const space = (size: number) => `
  <FrameLayout android:layout_width="match_parent" android:layout_height="${size}dp" />`;

const screen = (content: string) => `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
  android:layout_width="match_parent" android:layout_height="match_parent"
  android:orientation="vertical" android:background="@drawable/nuvora_widget_background"
  android:paddingLeft="16dp" android:paddingTop="14dp"
  android:paddingRight="16dp" android:paddingBottom="14dp">${content}
</LinearLayout>
`;

/** Same sizes and colors as `content-layout.tsx`: change both. */
const contentPreview = ({ title, amount, note: detail, lines }: Preview) =>
  screen(
    [
      text(title, 14, '#D3C6FA'),
      amount ? text(amount, 28, '#F6F2FF', true) : '',
      detail ? text(detail, 12, '#D3C6FA') : '',
      ...lines.map(
        (line) =>
          space(10) +
          text(line.name, 15, '#F6F2FF', true) +
          (line.percent === undefined ? '' : progress(line.percent)) +
          text(line.detail, 13, '#D3C6FA'),
      ),
    ].join(''),
  );

const action = (label: string, background: string, color: string) => `
  <TextView android:layout_width="match_parent" android:layout_height="48dp"
    android:gravity="center" android:maxLines="1" android:textSize="15sp" android:textStyle="bold"
    android:textColor="${color}" android:background="@drawable/${background}"
    android:text="${label}" />`;

/** Same as `quick-actions-layout.tsx`. */
const actionsPreview = screen(
  action('Anotar gasto', 'nuvora_widget_expense', '#3E2784') +
    space(8) +
    action('Anotar ingreso', 'nuvora_widget_income', '#F6F2FF'),
);

const shape = (color: string, radius: number) => `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <solid android:color="${color}" />
  <corners android:radius="${radius}dp" />
</shape>
`;

const ANCHOR = 'android:initialLayout=';

/**
 * Shows what each widget looks like in Android's list of widgets, from Android 12 on. Without it
 * the list only has the app's icon. `expo-widgets` has no option for this. Must be listed before it:
 * the last plugin writes its files first.
 */
const withWidgetPreviews: ConfigPlugin = (config) =>
  withDangerousMod(config, [
    'android',
    (config) => {
      const res = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res');
      const write = (file: string, content: string) => {
        const filePath = path.join(res, file);
        fs.mkdirSync(path.dirname(filePath), { recursive: true });
        fs.writeFileSync(filePath, content);
      };
      write('drawable/nuvora_widget_background.xml', shape('#3E2784', 24));
      write('drawable/nuvora_widget_expense.xml', shape('#F6F2FF', 18));
      write('drawable/nuvora_widget_income.xml', shape('#5B43A6', 18));

      const layouts = Object.entries(previews).map(([name, preview]) => [
        name,
        contentPreview(preview),
      ]);
      for (const [name, layout] of [...layouts, ['nuvora_actions', actionsPreview]]) {
        write(`layout/${name}_preview.xml`, layout);
        const info = path.join(res, `xml/${name}_info.xml`);
        const xml = fs.readFileSync(info, 'utf8');
        if (!xml.includes(ANCHOR)) throw new Error(`No place for the preview in ${info}.`);
        if (xml.includes('android:previewLayout=')) continue;
        fs.writeFileSync(
          info,
          xml.replace(ANCHOR, `android:previewLayout="@layout/${name}_preview"\n  ${ANCHOR}`),
        );
      }
      return config;
    },
  ]);

export default withWidgetPreviews;

import fs from 'node:fs';
import path from 'node:path';
import { type ConfigPlugin, withDangerousMod } from 'expo/config-plugins';

// With its extension: Expo runs the plugins one by one, without the resolver of the app.
import { changeInfo, widgetFiles } from './widget-files.ts';

type Line = { name: string; detail: string; percent?: number; hint?: string };
type Preview = {
  title: string;
  amount?: string;
  share?: { percent: number; text: string };
  lines: Line[];
  /** With the button to write down an expense. */
  adds?: boolean;
};

/**
 * The same as in `src/widgets/home-screen/ui`, where Android does not let the widgets share them.
 * A test compares both.
 */
export const colors = {
  surface: '#1C1C20',
  track: '#38383F',
  text: '#EFEEF2',
  secondary: '#A5A2AD',
  warning: '#FF8F72',
  accent: '#B99FFF',
  onAccent: '#1C0F45',
};

const NOTE = 'Datos de ejemplo';

/** By their name in `app.json`. Invented figures: the list is shown before anyone signs in. */
const previews: Record<string, Preview> = {
  NuvoraBalance: {
    title: 'Libre para gastar',
    amount: '$ 1.250.000',
    share: { percent: 60, text: 'De $ 2.080.000 en tus cuentas' },
    lines: [{ name: 'Viaje', detail: '$ 830.000' }],
    adds: true,
  },
  NuvoraPayments: {
    title: 'Próximos pagos',
    lines: [
      { name: 'Arriendo', detail: '$ 900.000', hint: 'Martes 5 de enero' },
      { name: 'Internet', detail: '$ 85.000', hint: 'Viernes 8 de enero' },
      { name: 'Visa', detail: 'Tarjeta', hint: 'Viernes 15 de enero' },
    ],
  },
  NuvoraExpenses: {
    title: 'Gastos del mes',
    amount: '$ 620.000',
    lines: [
      { name: 'Mercado', detail: '$ 430.000', percent: 72, hint: 'Quedan $ 170.000' },
      { name: 'Transporte', detail: '$ 190.000' },
    ],
    adds: true,
  },
  NuvoraSalary: {
    title: 'Reparto del salario',
    lines: [
      { name: 'Necesidades', detail: '$ 1.000.000', percent: 62, hint: 'Quedan $ 380.000' },
      { name: 'Ahorro', detail: '$ 400.000', percent: 75, hint: 'Faltan $ 100.000' },
    ],
  },
  NuvoraGoals: {
    title: 'Metas de ahorro',
    lines: [
      { name: 'Viaje', detail: '40 %', percent: 40, hint: '$ 400.000 de $ 1.000.000' },
      { name: 'Moto', detail: '75 %', percent: 75, hint: '$ 4.500.000 de $ 6.000.000' },
    ],
  },
  NuvoraFavorites: {
    title: 'Cajitas favoritas',
    lines: [
      { name: 'Viaje', detail: '$ 400.000' },
      { name: 'Regalos', detail: '$ 120.000' },
    ],
  },
};

/** As Android reads the text of its files. */
export const escaped = (value: string) =>
  value
    .replace(/\\/g, '\\\\')
    .replace(/^[@?]/, '\\$&')
    .replace(/'/g, "\\'")
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;');

type TextStyle = { size: number; color: string; medium?: boolean; width?: string };

const text = (value: string, { size, color, medium, width = 'match_parent' }: TextStyle) => `
  <TextView android:layout_width="${width}" android:layout_height="wrap_content"${width === '0dp' ? ' android:layout_weight="1"' : ''}
    android:maxLines="1" android:ellipsize="end" android:textSize="${size}sp"
    android:textColor="${color}"${medium ? ' android:fontFamily="sans-serif-medium"' : ''}
    android:text="${escaped(value)}" />`;

const bar = (percent: number, height: number) => `
  <ProgressBar style="@android:style/Widget.ProgressBar.Horizontal"
    android:layout_width="match_parent" android:layout_height="${height}dp"
    android:layout_marginTop="4dp" android:layout_marginBottom="4dp" android:max="100"
    android:progress="${percent}" android:progressTint="${colors.accent}"
    android:progressBackgroundTint="${colors.track}" />`;

const space = (size: number) => `
  <FrameLayout android:layout_width="match_parent" android:layout_height="${size}dp" />`;

const row = (content: string) => `
  <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
    android:orientation="horizontal" android:gravity="center_vertical">${content}
  </LinearLayout>`;

const screen = (content: string, gravity = 'top') => `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
  android:layout_width="match_parent" android:layout_height="match_parent"
  android:orientation="vertical" android:background="@drawable/nuvora_widget_background"
  android:gravity="${gravity}" android:paddingHorizontal="${gravity === 'top' ? 16 : 12}dp"
  android:paddingVertical="12dp">${content}
</LinearLayout>
`;

const secondary = (value: string) => text(value, { size: 12, color: colors.secondary });

const header = (title: string, adds?: boolean) =>
  row(`
  <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content"
    android:layout_weight="1" android:orientation="vertical">${text(title, { size: 14, color: colors.text })}${secondary(NOTE)}
  </LinearLayout>${
    adds
      ? `
  <TextView android:layout_width="48dp" android:layout_height="48dp" android:gravity="center"
    android:textSize="24sp" android:textColor="${colors.onAccent}"
    android:background="@drawable/nuvora_widget_add" android:text="+" />`
      : ''
  }`);

const lineOf = ({ name, detail, percent, hint }: Line) =>
  [
    space(8),
    row(
      text(name, { size: 14, color: colors.text, width: '0dp' }) +
        text(detail, { size: 14, color: colors.text, medium: true, width: 'wrap_content' }),
    ),
    percent === undefined ? '' : bar(percent, 4),
    hint ? secondary(hint) : '',
    space(4),
  ].join('');

/** Same sizes and colors as `content-layout.tsx`: change both. */
const contentPreview = ({ title, amount, share, lines, adds }: Preview) =>
  screen(
    [
      header(title, adds),
      amount ? text(amount, { size: 28, color: colors.text, medium: true }) : '',
      share ? space(4) + bar(share.percent, 8) + secondary(share.text) : '',
      space(4),
      ...lines.map(lineOf),
    ].join(''),
  );

const action = (label: string, background: string, color: string) => `
  <TextView android:layout_width="match_parent" android:layout_height="48dp"
    android:gravity="center" android:maxLines="1" android:textSize="15sp"
    android:fontFamily="sans-serif-medium" android:textColor="${color}"
    android:background="@drawable/${background}" android:text="${escaped(label)}" />`;

/** Same as `quick-actions-layout.tsx`. */
const actionsPreview = screen(
  action('Anotar gasto', 'nuvora_widget_expense', colors.onAccent) +
    space(8) +
    action('Anotar ingreso', 'nuvora_widget_income', colors.text),
  'center_vertical',
);

const layouts: Record<string, string> = {
  ...Object.fromEntries(
    Object.entries(previews).map(([name, preview]) => [name, contentPreview(preview)]),
  ),
  NuvoraActions: actionsPreview,
};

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
      write('drawable/nuvora_widget_background.xml', shape(colors.surface, 24));
      write('drawable/nuvora_widget_add.xml', shape(colors.accent, 16));
      write('drawable/nuvora_widget_expense.xml', shape(colors.accent, 12));
      write('drawable/nuvora_widget_income.xml', shape(colors.track, 12));

      for (const { name, file } of widgetFiles(config)) {
        const layout = layouts[name];
        if (!layout) throw new Error(`${name} has no preview. Add it to with-widget-previews.ts.`);
        write(`layout/${file}_preview.xml`, layout);
        changeInfo(res, file, (xml) => {
          if (!xml.includes(ANCHOR)) throw new Error(`No place for the preview of ${name}.`);
          return xml.replace(
            ANCHOR,
            `android:previewLayout="@layout/${file}_preview"\n  ${ANCHOR}`,
          );
        });
      }
      return config;
    },
  ]);

export default withWidgetPreviews;

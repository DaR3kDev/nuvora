import fs from 'node:fs';
import path from 'node:path';
import type { ExpoConfig } from 'expo/config';

/** The widgets of `app.json`, by the name that `expo-widgets` gives to their files. */
export function widgetFiles({ plugins }: Pick<ExpoConfig, 'plugins'>) {
  const plugin = plugins?.find((one) => Array.isArray(one) && one[0] === 'expo-widgets');
  const widgets: { name: string }[] = plugin?.[1]?.widgets ?? [];
  if (widgets.length === 0) throw new Error('app.json has no widgets for expo-widgets.');
  // "NuvoraBalance" becomes "nuvora_balance".
  return widgets.map(({ name }) => ({
    name,
    file: name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase(),
  }));
}

/** Changes what Android knows about a widget. `change` fails if it does not find its place. */
export function changeInfo(res: string, file: string, change: (xml: string) => string) {
  const info = path.join(res, `xml/${file}_info.xml`);
  if (!fs.existsSync(info)) throw new Error(`expo-widgets did not write ${info}.`);
  fs.writeFileSync(info, change(fs.readFileSync(info, 'utf8')));
}

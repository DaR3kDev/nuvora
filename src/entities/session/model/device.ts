export type Device = {
  id: string;
  /** "Chrome en Windows" */
  name: string;
  /** Whether it is a phone with the app. */
  isApp: boolean;
  /** The one that is asking. */
  current: boolean;
  /** Milliseconds since 1970. The last use is only written once a day. */
  since: number;
  lastUsed: number;
};

type Names = [mark: RegExp, name: string][];

// In order: most browsers also say that they are Chrome or Safari.
const browsers: Names = [
  [/Edg(e|A|iOS)?\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Safari\//, 'Safari'],
];
const systems: Names = [
  [/iPhone/, 'iPhone'],
  [/iPad/, 'iPad'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/Macintosh|Mac OS X/, 'Mac'],
  [/CrOS/, 'Chromebook'],
  [/Linux/, 'Linux'],
];
/** What the app's own requests say: the libraries of each system that make them. */
const apps: Names = [
  [/^okhttp\//, 'App en Android'],
  [/CFNetwork\//, 'App en iPhone'],
];

const find = (names: Names, text: string) => names.find(([mark]) => mark.test(text))?.[1];

/** What a request says of the device it comes from, which never includes its model. */
export function describeDevice(userAgent: string | null): Pick<Device, 'name' | 'isApp'> {
  const text = userAgent ?? '';
  const app = find(apps, text);
  if (app) return { name: app, isApp: true };
  const [browser, system] = [find(browsers, text), find(systems, text)];
  const name = browser && system ? `${browser} en ${system}` : (browser ?? system);
  return { name: name ?? 'Dispositivo desconocido', isApp: false };
}

import * as z from 'zod';
import { create } from 'zustand';

import { readSaved, writeSaved } from './storage';

export const themeModes = ['system', 'light', 'dark'] as const;
export type ThemeMode = (typeof themeModes)[number];

export const accents = [
  'violet',
  'blue',
  'teal',
  'olive',
  'amber',
  'orange',
  'pink',
  'graphite',
] as const;
export type Accent = (typeof accents)[number];

/** Parts of the first screen that can be left out. The balance and the month always show. */
export const homeSections = ['salary', 'categories', 'recent'] as const;
export type HomeSection = (typeof homeSections)[number];

export const startTabs = ['Dashboard', 'Transactions', 'Pockets', 'Accounts'] as const;
export type StartTab = (typeof startTabs)[number];

export const MAX_HOME_TITLE = 20;

/** What a pocket looks like here. Each part is left out until it is chosen. */
const pocketLookSchema = z.object({
  color: z.enum(accents).optional().catch(undefined),
  icon: z.string().optional().catch(undefined),
});
export type PocketLook = z.infer<typeof pocketLookSchema>;

// The storage of the phone holds about 2 KB: a part of the id is enough to tell pockets apart, and
// the looks of the ones that no longer exist end up leaving.
const MAX_LOOKS = 28;
const lookKey = (pocketId: string) => pocketId.slice(0, 8);

// Each one falls back on its own, so one that is no longer valid does not lose the rest.
const schema = z.object({
  mode: z.enum(themeModes).catch('system'),
  accent: z.enum(accents).catch('violet'),
  hideAmounts: z.boolean().catch(false),
  hiddenSections: z.array(z.enum(homeSections)).catch([]),
  /** From top to bottom. One that is missing, because it is new, goes last. */
  sectionOrder: z
    .array(z.enum(homeSections))
    .catch([])
    .transform((order) => [...new Set([...order, ...homeSections])]),
  /** Black instead of dark gray, for screens that turn off their black dots. */
  pureBlack: z.boolean().catch(false),
  /** Over the first screen. Empty for the name of the app. */
  homeTitle: z.string().max(MAX_HOME_TITLE).catch(''),
  startTab: z.enum(startTabs).catch('Dashboard'),
  /** The first steps, which the person hid or finished. */
  guideHidden: z.boolean().catch(false),
  /** Of the last movement, to offer it in the next one. */
  lastAccountId: z.string().catch(''),
  pocketLooks: z.record(z.string(), pocketLookSchema).catch({}),
});
export type Preferences = z.infer<typeof schema>;

function read(): Preferences {
  try {
    return schema.parse(JSON.parse(readSaved() ?? '{}'));
  } catch {
    return schema.parse({});
  }
}

/** How this device shows the app. They stay on it, also after signing out. */
export const usePreferences = create<Preferences>(read);

export function setPreferences(changes: Partial<Preferences>) {
  usePreferences.setState(changes);
  try {
    writeSaved(JSON.stringify(usePreferences.getState()));
  } catch {
    // It could not be saved: the choice lasts until the app closes.
  }
}

export function toggleHomeSection(section: HomeSection) {
  const { hiddenSections } = usePreferences.getState();
  setPreferences({
    hiddenSections: hiddenSections.includes(section)
      ? hiddenSections.filter((other) => other !== section)
      : [...hiddenSections, section],
  });
}

/** Changes its place with the one above. */
export function raiseHomeSection(section: HomeSection) {
  const order = [...usePreferences.getState().sectionOrder];
  const place = order.indexOf(section);
  if (place < 1) return;
  order.splice(place, 1);
  order.splice(place - 1, 0, section);
  setPreferences({ sectionOrder: order });
}

const plain: PocketLook = {};
export const usePocketLook = (pocketId: string) =>
  usePreferences(({ pocketLooks }) => pocketLooks[lookKey(pocketId)] ?? plain);

export function setPocketLook(pocketId: string, changes: PocketLook) {
  const key = lookKey(pocketId);
  const { [key]: last, ...others } = usePreferences.getState().pocketLooks;
  const look = { ...last, ...changes };
  const looks = Object.entries(others);
  if (look.color || look.icon) looks.push([key, look]);
  setPreferences({ pocketLooks: Object.fromEntries(looks.slice(-MAX_LOOKS)) });
}

/** What the person chose about how the app looks. Hiding the amounts is privacy, and stays. */
const personal = ({
  mode,
  accent,
  pureBlack,
  homeTitle,
  hiddenSections,
  sectionOrder,
  startTab,
  pocketLooks,
}: Preferences) => ({
  mode,
  accent,
  pureBlack,
  homeTitle,
  hiddenSections,
  sectionOrder,
  startTab,
  pocketLooks,
});

const original = personal(schema.parse({}));
const originalText = JSON.stringify(original);

export const useIsPersonalized = () =>
  usePreferences((preferences) => JSON.stringify(personal(preferences)) !== originalText);

/** Goes back to how the app came. Returns how to undo it. */
export function resetPersonalization() {
  const last = personal(usePreferences.getState());
  setPreferences(original);
  return () => setPreferences(last);
}

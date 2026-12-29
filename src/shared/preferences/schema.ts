import * as z from 'zod';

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

/** The drawing that stands for the app, inside of it. */
export const logos = [
  'rabbit',
  'fox',
  'owl',
  'mountain',
  'sunset',
  'forest',
  'balloon',
  'plant',
] as const;
export type LogoLook = (typeof logos)[number];

/** How thick the lines of the icons are. */
export const iconLines = ['thin', 'normal', 'thick'] as const;
export type IconLine = (typeof iconLines)[number];

/** Parts of the first screen that can be left out. The balance and the month always show. */
export const homeSections = [
  'streak',
  'shortcuts',
  'salary',
  'budgets',
  'categories',
  'recent',
] as const;
export type HomeSection = (typeof homeSections)[number];

/** Where the first screen can take to in one touch. */
export const shortcuts = [
  'budgets',
  'debts',
  'recurring',
  'transfer',
  'salary',
  'compare',
  'categories',
  'search',
] as const;
export type Shortcut = (typeof shortcuts)[number];

export const startTabs = ['Dashboard', 'Transactions', 'Pockets', 'Accounts'] as const;
export type StartTab = (typeof startTabs)[number];

export const MAX_HOME_TITLE = 20;

/** What a pocket looks like here. Each part is left out until it is chosen. */
const pocketLookSchema = z.object({
  color: z.enum(accents).optional().catch(undefined),
  icon: z.string().optional().catch(undefined),
});
export type PocketLook = z.infer<typeof pocketLookSchema>;

// Each one falls back on its own, so one that is no longer valid does not lose the rest.
export const schema = z.object({
  mode: z.enum(themeModes).catch('system'),
  accent: z.enum(accents).catch('violet'),
  logo: z.enum(logos).catch('rabbit'),
  iconLine: z.enum(iconLines).catch('normal'),
  hideAmounts: z.boolean().catch(false),
  hiddenSections: z.array(z.enum(homeSections)).catch([]),
  /** From top to bottom. The newer ones go first in the orders saved before they existed. */
  sectionOrder: z
    .array(z.enum(homeSections))
    .catch([])
    .transform((order) => [
      ...new Set([
        ...homeSections.slice(0, 2).filter((section) => !order.includes(section)),
        ...order,
        ...homeSections,
      ]),
    ]),
  /** In the order they were chosen. */
  shortcuts: z.array(z.enum(shortcuts)).catch(['budgets', 'debts', 'recurring']),
  /** Black instead of dark gray, for screens that turn off their black dots. */
  pureBlack: z.boolean().catch(false),
  /** Over the first screen. Empty for the name of the app. */
  homeTitle: z.string().max(MAX_HOME_TITLE).catch(''),
  startTab: z.enum(startTabs).catch('Dashboard'),
  /** What the app is for, told before the first sign-in. */
  welcomeSeen: z.boolean().catch(false),
  /** The first steps, which the person hid or finished. */
  guideHidden: z.boolean().catch(false),
  /** Whether the phone looks for new versions with the app closed. */
  announceUpdates: z.boolean().catch(true),
  /** The offer to turn on the reminders, answered. */
  remindersOffered: z.boolean().catch(false),
  /** The last month whose summary was seen or left aside. */
  summarySeen: z.string().catch(''),
  /** Of the last movement, to offer it in the next one. */
  lastAccountId: z.string().catch(''),
  /** The one a new movement starts with. Empty for the last one used. */
  usualAccountId: z.string().catch(''),
  categoryOrder: z.enum(['use', 'name']).catch('use'),
  /** Saving a new movement leaves its form ready for another. */
  keepAdding: z.boolean().catch(false),
  pocketLooks: z.record(z.string(), pocketLookSchema).catch({}),
});
export type Preferences = z.infer<typeof schema>;

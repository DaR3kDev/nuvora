import './global.css';

import { Uniwind, useUniwind } from 'uniwind';

import { type Accent, accents, usePreferences } from '../preferences';

/**
 * For what takes a color instead of a class: icons, navigation and the system's own controls. The
 * values match `global.css`: change both.
 *
 * Almost gray surfaces and ink for text and buttons. The accent, which the user chooses, is left for
 * the money: the bars that measure it and the button that records it. `raised` is the neutral step for
 * what can be pressed or written in.
 */
const colors = {
  light: {
    background: '#FAFAFB',
    surface: '#FFFFFF',
    /** The tab bar, almost opaque so the icons stay clear over the content. */
    floating: 'rgba(255, 255, 255, 0.98)',
    raised: '#F0EFF3',
    border: '#E4E2E9',
    text: '#1A1820',
    textSecondary: '#66626F',
    income: '#17774A',
    expense: '#BF3419',
  },
  dark: {
    background: '#121214',
    surface: '#1A1A1D',
    floating: 'rgba(35, 35, 39, 0.98)',
    raised: '#232327',
    border: '#323238',
    text: '#EFEEF2',
    textSecondary: '#A5A2AD',
    income: '#6FD39B',
    expense: '#FF8F72',
  },
} as const;

/** All of them can be read on the background, and `onAccent` over them. */
export const accentColors = {
  violet: {
    light: { accent: '#6538CF', onAccent: '#FFFFFF' },
    dark: { accent: '#B99FFF', onAccent: '#1C0F45' },
  },
  blue: {
    light: { accent: '#1D5FD1', onAccent: '#FFFFFF' },
    dark: { accent: '#8FB8FF', onAccent: '#0B1F45' },
  },
  teal: {
    light: { accent: '#0B7285', onAccent: '#FFFFFF' },
    dark: { accent: '#6CCFE0', onAccent: '#06303A' },
  },
  pink: {
    light: { accent: '#B0287F', onAccent: '#FFFFFF' },
    dark: { accent: '#FF9BD2', onAccent: '#45092F' },
  },
  amber: {
    light: { accent: '#8F5400', onAccent: '#FFFFFF' },
    dark: { accent: '#F2B95C', onAccent: '#3B2400' },
  },
} as const satisfies Record<Accent, unknown>;

const withAccent = (accent: Accent) => ({
  light: { ...colors.light, ...accentColors[accent].light },
  dark: { ...colors.dark, ...accentColors[accent].dark },
});

// Made once, so a component only draws again when its colors change.
const themes = Object.fromEntries(accents.map((accent) => [accent, withAccent(accent)])) as Record<
  Accent,
  ReturnType<typeof withAccent>
>;

export type ThemeColor = keyof ReturnType<typeof withAccent>['light'];

/** The one on screen: the user's choice or, without one, the phone's. */
export const useColorScheme = () => (useUniwind().theme === 'dark' ? 'dark' : 'light');

export function useTheme() {
  const accent = usePreferences((preferences) => preferences.accent);
  return themes[accent][useColorScheme()];
}

/** Classes such as `bg-primary` take their color from here. */
function apply({ mode, accent }: ReturnType<typeof usePreferences.getState>) {
  for (const scheme of ['light', 'dark'] as const) {
    Uniwind.updateCSSVariables(scheme, { '--color-primary': accentColors[accent][scheme].accent });
  }
  Uniwind.setTheme(mode);
}

// Before the first screen is drawn, and then with each change.
apply(usePreferences.getState());
usePreferences.subscribe((next, last) => {
  if (next.mode !== last.mode || next.accent !== last.accent) apply(next);
});

export const Spacing = { one: 4, two: 8, three: 16, four: 24, five: 32 } as const;
export const MaxContentWidth = 640;
/** The tab bar floats over the content, so screens leave this room at their end. */
export const TabBar = {
  height: 60,
  /** Distance to the bottom edge, above the system's own bar. */
  bottom: (inset: number) => Math.max(inset + 4, 16),
} as const;

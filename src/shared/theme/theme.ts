import './global.css';

import { Uniwind, useUniwind } from 'uniwind';

import { type Accent, accents, usePreferences } from '../preferences';

/**
 * For what takes a color instead of a class: icons, navigation and the system's own controls. The
 * values match `global.css`: change both.
 *
 * Almost gray, with what belongs together on a lighter `surface`, and ink for text and buttons. The
 * accent, which the user chooses, is left for the money: the bars that measure it, the button that records it, and the open section. `raised` is the neutral step for
 * the buttons and the empty part of what fills.
 */
const colors = {
  light: {
    background: '#F5F4F7',
    surface: '#FFFFFF',
    raised: '#EAE8EF',
    border: '#DEDBE5',
    text: '#1A1820',
    textSecondary: '#66626F',
    income: '#17774A',
    expense: '#BF3419',
  },
  dark: {
    background: '#121214',
    surface: '#1C1C20',
    raised: '#2A2A2F',
    border: '#38383F',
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
  olive: {
    light: { accent: '#4F6600', onAccent: '#FFFFFF' },
    dark: { accent: '#BCD46C', onAccent: '#262F00' },
  },
  pink: {
    light: { accent: '#B0287F', onAccent: '#FFFFFF' },
    dark: { accent: '#FF9BD2', onAccent: '#45092F' },
  },
  amber: {
    light: { accent: '#8F5400', onAccent: '#FFFFFF' },
    dark: { accent: '#F2B95C', onAccent: '#3B2400' },
  },
  orange: {
    light: { accent: '#B24510', onAccent: '#FFFFFF' },
    dark: { accent: '#FFA877', onAccent: '#441B00' },
  },
  graphite: {
    light: { accent: '#45414F', onAccent: '#FFFFFF' },
    dark: { accent: '#CFCBD9', onAccent: '#1A1820' },
  },
} as const satisfies Record<Accent, unknown>;

/** Over the dark colors, for who prefers black. */
const black = { background: '#000000', surface: '#151518' } as const;

const withAccent = (accent: Accent) => {
  const dark = { ...colors.dark, ...accentColors[accent].dark };
  return {
    light: { ...colors.light, ...accentColors[accent].light },
    dark,
    black: { ...dark, ...black },
  };
};

// Made once, so a component only draws again when its colors change.
const themes = Object.fromEntries(accents.map((accent) => [accent, withAccent(accent)])) as Record<
  Accent,
  ReturnType<typeof withAccent>
>;

export type ThemeColor = keyof ReturnType<typeof withAccent>['light'];

/** The one on screen: the user's choice or, without one, the phone's. */
export const useColorScheme = () => (useUniwind().theme === 'dark' ? 'dark' : 'light');

/** To color what is drawn over ink, which has the light of the other theme. */
export const useInkColors = () => colors[useColorScheme() === 'dark' ? 'light' : 'dark'];

/** One of the themes, whichever is on screen, to show what it is like. */
export const themeOf = (scheme: 'light' | 'dark', accent: Accent, pureBlack: boolean) =>
  themes[accent][scheme === 'dark' && pureBlack ? 'black' : scheme];

export function useTheme() {
  const accent = usePreferences((preferences) => preferences.accent);
  const pureBlack = usePreferences((preferences) => preferences.pureBlack);
  const scheme = useColorScheme();
  return themes[accent][scheme === 'dark' && pureBlack ? 'black' : scheme];
}

/** Classes such as `bg-primary` take their color from here. */
function apply({ mode, accent, pureBlack }: ReturnType<typeof usePreferences.getState>) {
  for (const scheme of ['light', 'dark'] as const) {
    Uniwind.updateCSSVariables(scheme, { '--color-primary': accentColors[accent][scheme].accent });
  }
  const { background, surface } = pureBlack ? black : colors.dark;
  Uniwind.updateCSSVariables('dark', {
    '--color-background': background,
    '--color-popover': surface,
  });
  Uniwind.setTheme(mode);
}

// Before the first screen is drawn, and then with each change.
apply(usePreferences.getState());
usePreferences.subscribe((next, last) => {
  if (next.mode !== last.mode || next.accent !== last.accent || next.pureBlack !== last.pureBlack) {
    apply(next);
  }
});

export const Spacing = { one: 4, two: 8, three: 16, four: 24, five: 32 } as const;
export const MaxContentWidth = 640;

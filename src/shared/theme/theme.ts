import './global.css';

import { useColorScheme } from './use-color-scheme';

/**
 * For what takes a color instead of a class: icons, navigation and the system's own controls. The
 * values match `global.css`: change both.
 *
 * Almost gray surfaces and ink for text and buttons. Violet, the color of the logo, is left for the
 * money: the bars that measure it and the button that records it. `raised` is the neutral step for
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
    accent: '#6538CF',
    onAccent: '#FFFFFF',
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
    accent: '#B99FFF',
    onAccent: '#1C0F45',
    income: '#6FD39B',
    expense: '#FF8F72',
  },
} as const;

export type ThemeColor = keyof typeof colors.light;

export function useTheme() {
  return colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
}

export const Spacing = { one: 4, two: 8, three: 16, four: 24, five: 32 } as const;
export const Radius = { control: 12, card: 16 } as const;
export const MaxContentWidth = 640;
/** The tab bar floats over the content, so screens leave this room at their end. */
export const TabBar = {
  height: 60,
  /** Distance to the bottom edge, above the system's own bar. */
  bottom: (inset: number) => Math.max(inset + 4, 16),
} as const;

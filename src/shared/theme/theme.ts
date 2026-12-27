import './global.css';

import { useColorScheme } from './use-color-scheme';

/**
 * Violet palette on neutral surfaces, matching the logo. Violet marks the balance, what is selected
 * and the main action. `raised` is the neutral step for everything else that can be pressed.
 */
const colors = {
  light: {
    background: '#F3F2F8',
    surface: '#FFFFFF',
    selected: '#E5DCFB',
    /** The tab bar, almost opaque so the icons stay clear over the content. */
    floating: 'rgba(255, 255, 255, 0.98)',
    raised: '#E6E3EF',
    border: '#E6E4EE',
    text: '#17151F',
    textSecondary: '#625E70',
    accent: '#6538CF',
    onAccent: '#FFFFFF',
    hero: '#5A2FC2',
    onHero: '#FFFFFF',
    income: '#17774A',
    expense: '#BF3419',
  },
  dark: {
    background: '#08070C',
    surface: '#1A1822',
    selected: '#3A2C66',
    floating: 'rgba(38, 35, 50, 0.98)',
    raised: '#292635',
    border: '#2C2938',
    text: '#F3F1FA',
    textSecondary: '#ABA6BB',
    accent: '#B99FFF',
    onAccent: '#1C0F45',
    hero: '#3E2784',
    onHero: '#F6F2FF',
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

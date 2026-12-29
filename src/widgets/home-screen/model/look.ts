import { usePreferences } from '~/shared/preferences';
import { accentColors } from '~/shared/theme';

/** The color that the user chose, over the dark background that every widget has. */
export type WidgetLook = { accent: string; onAccent: string };

export const useWidgetLook = (): WidgetLook =>
  accentColors[usePreferences((preferences) => preferences.accent)].dark;

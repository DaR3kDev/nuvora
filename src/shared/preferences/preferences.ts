import * as z from 'zod';
import { create } from 'zustand';

import { readSaved, writeSaved } from './storage';

export const themeModes = ['system', 'light', 'dark'] as const;
export type ThemeMode = (typeof themeModes)[number];

export const accents = ['violet', 'blue', 'teal', 'pink', 'amber'] as const;
export type Accent = (typeof accents)[number];

/** Parts of the first screen that can be left out. The balance and the month always show. */
export const homeSections = ['salary', 'categories', 'recent'] as const;
export type HomeSection = (typeof homeSections)[number];

// Each one falls back on its own, so one that is no longer valid does not lose the rest.
const schema = z.object({
  mode: z.enum(themeModes).catch('system'),
  accent: z.enum(accents).catch('violet'),
  hideAmounts: z.boolean().catch(false),
  hiddenSections: z.array(z.enum(homeSections)).catch([]),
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

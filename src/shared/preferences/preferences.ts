import { create } from 'zustand';

import { toggled } from '../lib/lists';
import { type HomeSection, type Preferences, type Shortcut, schema } from './schema';
import { readSaved, writeSaved } from './storage';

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
    hiddenSections: toggled(hiddenSections, section),
  });
}

export function toggleShortcut(shortcut: Shortcut) {
  const { shortcuts: chosen } = usePreferences.getState();
  setPreferences({
    shortcuts: toggled(chosen, shortcut),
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

import { setPreferences, usePreferences } from './preferences';
import { type Preferences, schema } from './schema';

/** What the person chose about how the app looks and works. Hiding the amounts is privacy, and stays. */
const personalKeys = [
  'mode',
  'accent',
  'pureBlack',
  'logo',
  'iconLine',
  'homeTitle',
  'hiddenSections',
  'sectionOrder',
  'startTab',
  'shortcuts',
  'usualAccountId',
  'categoryOrder',
  'keepAdding',
  'pocketLooks',
] as const satisfies (keyof Preferences)[];

const personal = (preferences: Preferences) =>
  Object.fromEntries(personalKeys.map((key) => [key, preferences[key]])) as Pick<
    Preferences,
    (typeof personalKeys)[number]
  >;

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

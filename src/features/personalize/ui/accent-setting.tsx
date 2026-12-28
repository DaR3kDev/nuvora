import { setPreferences, usePreferences } from '~/shared/preferences';

import { ColorChoices } from './color-choices';

export function AccentSetting() {
  const accent = usePreferences((preferences) => preferences.accent);
  return <ColorChoices value={accent} onChange={(next) => setPreferences({ accent: next })} />;
}

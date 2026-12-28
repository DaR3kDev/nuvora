import { setPreferences, usePreferences } from '~/shared/preferences';
import { SwitchRow } from '~/shared/ui';

export function BlackSetting() {
  const pureBlack = usePreferences((preferences) => preferences.pureBlack);
  return (
    <SwitchRow
      label="Negro puro"
      detail="En pantallas OLED gasta menos batería"
      value={pureBlack}
      onChange={(next) => setPreferences({ pureBlack: next })}
    />
  );
}

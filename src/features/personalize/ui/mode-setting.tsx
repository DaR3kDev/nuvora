import { setPreferences, type ThemeMode, usePreferences } from '~/shared/preferences';
import { Choices } from '~/shared/ui';

const options: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'Automático' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
];

export function ModeSetting() {
  const mode = usePreferences((preferences) => preferences.mode);
  return (
    <Choices
      label="Tema"
      options={options}
      value={mode}
      onChange={(next) => setPreferences({ mode: next })}
      segmented
    />
  );
}

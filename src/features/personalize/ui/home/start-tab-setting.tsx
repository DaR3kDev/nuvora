import { type StartTab, setPreferences, startTabs, usePreferences } from '~/shared/preferences';
import { Choices } from '~/shared/ui';

const labels: Record<StartTab, string> = {
  Dashboard: 'Inicio',
  Transactions: 'Movimientos',
  Pockets: 'Cajitas',
  Accounts: 'Cuentas',
};
const options = startTabs.map((value) => ({ value, label: labels[value] }));

/** In a browser the address decides what opens. */
export const canChooseStart = process.env.EXPO_OS !== 'web';

export function StartTabSetting() {
  const startTab = usePreferences((preferences) => preferences.startTab);
  return (
    <Choices
      label="Al abrir Nuvora"
      options={options}
      value={startTab}
      onChange={(next) => setPreferences({ startTab: next })}
    />
  );
}

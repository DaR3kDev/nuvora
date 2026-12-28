import { usableAccounts, useAccounts } from '~/entities/account';
import { setPreferences, usePreferences } from '~/shared/preferences';
import { Choices, SwitchRow, toOptions } from '~/shared/ui';

const orders = [
  { value: 'use', label: 'Más usadas primero' },
  { value: 'name', label: 'Por nombre' },
] as const;

/** The account that a new movement starts with. */
export function UsualAccountSetting() {
  const accounts = usableAccounts(useAccounts().data ?? []);
  const usual = usePreferences((preferences) => preferences.usualAccountId);
  return (
    <Choices
      label="Cuenta al empezar"
      options={[{ value: '', label: 'La última que usé' }, ...toOptions(accounts)]}
      // One that is no longer there leaves the first option on.
      value={accounts.some(({ id }) => id === usual) ? usual : ''}
      onChange={(next) => setPreferences({ usualAccountId: next })}
    />
  );
}

export function CategoryOrderSetting() {
  const order = usePreferences((preferences) => preferences.categoryOrder);
  return (
    <Choices
      label="Orden de las categorías"
      options={orders}
      value={order}
      onChange={(next) => setPreferences({ categoryOrder: next })}
    />
  );
}

export function KeepAddingSetting() {
  const keepAdding = usePreferences((preferences) => preferences.keepAdding);
  return (
    <SwitchRow
      label="Anotar varios seguidos"
      detail="Al guardar, queda listo para otro en vez de cerrarse"
      value={keepAdding}
      onChange={(next) => setPreferences({ keepAdding: next })}
    />
  );
}

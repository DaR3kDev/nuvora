import IconEye from '@tabler/icons-react-native/IconEye';
import IconEyeOff from '@tabler/icons-react-native/IconEyeOff';

import { setPreferences, usePreferences } from '~/shared/preferences';
import { IconButton, SwitchRow } from '~/shared/ui';

const useHidden = () => usePreferences(({ hideAmounts }) => hideAmounts);
const setHidden = (hideAmounts: boolean) => setPreferences({ hideAmounts });

export function AmountsSetting() {
  return (
    <SwitchRow
      label="Ocultar valores"
      detail="Para abrir Nuvora con gente cerca. También con el ojo de Inicio."
      value={useHidden()}
      onChange={setHidden}
    />
  );
}

/** The same, at hand next to the balance. */
export function AmountsButton() {
  const hidden = useHidden();
  return (
    <IconButton
      label={hidden ? 'Mostrar valores' : 'Ocultar valores'}
      icon={hidden ? IconEyeOff : IconEye}
      color="textSecondary"
      onPress={() => setHidden(!hidden)}
    />
  );
}

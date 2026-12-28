import type { Control } from 'react-hook-form';
import type { PocketInput } from '~/entities/pocket';
import { FormMoneyField, FormTextField, Text } from '~/shared/ui';

import type { Values } from '../model/values';

/** The money that goes into the pocket by itself: from each income, or on a day of the month. */
export function AutoContributions({ control }: { control: Control<Values, unknown, PocketInput> }) {
  return (
    <>
      <Text variant="heading" accessibilityRole="header">
        Aportes automáticos
      </Text>
      <FormTextField
        control={control}
        name="incomePercent"
        label="Porcentaje de cada ingreso"
        hint="De cada ingreso que registres en la cuenta, esta parte pasa a la cajita."
        placeholder="Ej. 12,5"
        keyboardType="decimal-pad"
        maxLength={5}
      />
      <FormMoneyField control={control} name="autoAmount" label="Aporte fijo cada mes" />
      <FormTextField
        control={control}
        name="autoDay"
        label="Día del aporte"
        hint="Entre 1 y 28. Se hace al abrir Nuvora ese día o después, si la cuenta tiene saldo."
        placeholder="Ej. 15"
        keyboardType="number-pad"
        maxLength={2}
      />
    </>
  );
}

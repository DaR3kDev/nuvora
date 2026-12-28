import type { Control } from 'react-hook-form';
import type * as z from 'zod';
import { FormMoneyField, FormTextField } from '~/shared/ui';

import type { AccountValues, formSchema } from '../model/form-schema';

type Props = { control: Control<AccountValues, unknown, z.output<typeof formSchema>> };

/** What only a credit card has. All of it can be left out. */
export function CardFields({ control }: Props) {
  return (
    <>
      <FormMoneyField
        control={control}
        name="creditLimit"
        label="Cupo (opcional)"
        hint="Para ver cuánto te queda disponible en la tarjeta"
      />
      <FormTextField
        control={control}
        name="cutoffDay"
        label="Día de corte (opcional)"
        hint="Lo que compres después entra en el siguiente extracto"
        placeholder="Ej. 15"
        keyboardType="number-pad"
        maxLength={2}
      />
      <FormTextField
        control={control}
        name="paymentDay"
        label="Día de pago (opcional)"
        hint="Con los dos días, Nuvora te dice cuánto pagar y cuándo"
        placeholder="Ej. 5"
        keyboardType="number-pad"
        maxLength={2}
      />
    </>
  );
}

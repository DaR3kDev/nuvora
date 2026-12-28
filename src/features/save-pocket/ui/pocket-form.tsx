import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useFormState } from 'react-hook-form';

import type { Account } from '~/entities/account';
import { type Pocket, type PocketInput, pocketSchema, savePocket } from '~/entities/pocket';
import { formatPercent, parsePercent, useRecordId } from '~/shared/lib';
import {
  Disclosure,
  FormActions,
  FormChoices,
  FormMoneyField,
  FormOptionalDateField,
  FormTextField,
  Text,
} from '~/shared/ui';

type Props = {
  pocket?: Pocket;
  /** Accounts that can hold pockets. */
  accounts: Account[];
  /** With the id, to go on to the new one. */
  onDone: (id: string) => void;
};

type Values = {
  name: string;
  description: string;
  accountId: string;
  goalAmount: number;
  deadline: string;
  autoAmount: number;
  autoDay: string;
  incomePercent: string;
};

/** Fields left empty mean "without one". Text that is not a number is left for the schema. */
const toInput = (values: Values): PocketInput => ({
  ...values,
  goalAmount: values.goalAmount || null,
  deadline: values.deadline.trim() || null,
  autoAmount: values.autoAmount || null,
  autoDay: values.autoDay.trim() ? Number(values.autoDay) : null,
  incomePercent: parsePercent(values.incomePercent),
});

const resolver = zodResolver(pocketSchema);

export function PocketForm({ pocket, accounts, onDone }: Props) {
  const id = useRecordId(pocket?.id);
  const form = useForm<Values, unknown, PocketInput>({
    resolver: async (values, context, options) =>
      // biome-ignore lint/suspicious/noExplicitAny: the schema reads the converted values
      resolver(toInput(values), context, options as any) as any,
    defaultValues: {
      name: pocket?.name ?? '',
      description: pocket?.description ?? '',
      accountId: pocket?.accountId ?? (accounts.length === 1 ? accounts[0].id : ''),
      goalAmount: pocket?.goalAmount ?? 0,
      deadline: pocket?.deadline ?? '',
      autoAmount: pocket?.autoAmount ?? 0,
      autoDay: pocket?.autoDay ? String(pocket.autoDay) : '',
      incomePercent: pocket?.incomePercent ? formatPercent(pocket.incomePercent) : '',
    },
  });
  const { control } = form;
  const { errors } = useFormState({ control });
  // Open when there is something to see: what was already chosen, or a mistake to correct.
  const [more, setMore] = useState(
    Boolean(
      pocket &&
        (pocket.deadline || pocket.description || pocket.autoAmount || pocket.incomePercent > 0),
    ),
  );
  const open =
    more ||
    Boolean(
      errors.deadline ||
        errors.description ||
        errors.autoAmount ||
        errors.autoDay ||
        errors.incomePercent,
    );

  return (
    <>
      <FormTextField
        control={control}
        name="name"
        label="Nombre"
        placeholder="Ej. Viaje a San Andrés"
        maxLength={40}
        autoFocus={!pocket}
      />
      {!pocket && (
        <FormChoices
          control={control}
          name="accountId"
          label="¿En qué cuenta está el dinero?"
          hint="El dinero sigue en la cuenta, apartado. Luego no se puede cambiar."
          options={accounts.map(({ id: value, name }) => ({ value, label: name }))}
        />
      )}
      <FormMoneyField
        control={control}
        name="goalAmount"
        label="Meta (opcional)"
        hint="Cuánto quieres reunir"
      />
      <Disclosure
        title="Más opciones"
        detail="Fecha límite, descripción y aportes automáticos"
        open={open}
        onToggle={() => setMore(!open)}
      >
        <FormOptionalDateField control={control} name="deadline" label="Fecha límite (opcional)" />
        <FormTextField
          control={control}
          name="description"
          label="Descripción (opcional)"
          placeholder="Para qué estás ahorrando"
          maxLength={200}
        />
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
      </Disclosure>
      <FormActions
        form={form}
        onSave={(input) => savePocket(id, !pocket, input)}
        savedMessage={
          pocket
            ? 'Cajita actualizada'
            : { title: 'Cajita creada', detail: 'Ya puedes hacer tu primer aporte' }
        }
        onDone={() => onDone(id)}
      />
    </>
  );
}

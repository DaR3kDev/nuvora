import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';

import {
  type Account,
  accountSchema,
  accountTypeLabels,
  accountTypes,
  deleteAccount,
  saveAccount,
} from '~/entities/account';
import { useRecordId } from '~/shared/lib';
import { FormActions, FormChoices, FormMoneyField, FormTextField } from '~/shared/ui';

type Props = { account?: Account; onDone: () => void };

const typeOptions = accountTypes.map((value) => ({ value, label: accountTypeLabels[value] }));
const signOptions = [
  { value: 'positive', label: 'Tengo' },
  { value: 'negative', label: 'Debo' },
] as const;

/** The form asks for the amount and its sign apart, because number pads have no minus key. */
const formSchema = accountSchema
  .extend({ sign: z.enum(['positive', 'negative']) })
  .transform(({ sign, ...input }) => ({
    ...input,
    // `0 * -1` is -0, which would be shown and compared differently.
    initialBalance:
      sign === 'negative' && input.initialBalance > 0
        ? -input.initialBalance
        : input.initialBalance,
  }));

export function AccountForm({ account, onDone }: Props) {
  const id = useRecordId(account?.id);
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: account?.name ?? '',
      type: account?.type ?? 'cash',
      initialBalance: Math.abs(account?.initialBalance ?? 0),
      sign: (account?.initialBalance ?? 0) < 0 ? ('negative' as const) : ('positive' as const),
    },
  });
  const { control } = form;

  return (
    <>
      <FormTextField
        control={control}
        name="name"
        label="Nombre"
        placeholder="Ej. Billetera"
        maxLength={40}
        autoFocus={!account}
      />
      <FormChoices control={control} name="type" label="Tipo" options={typeOptions} />
      <FormChoices
        control={control}
        name="sign"
        label="Al empezar a usar Nuvora"
        options={signOptions}
      />
      <FormMoneyField control={control} name="initialBalance" label="Saldo inicial" />
      <FormActions
        form={form}
        onSave={(input) => saveAccount(id, !account, input)}
        onDelete={account && (() => deleteAccount(id))}
        onDone={onDone}
      />
    </>
  );
}

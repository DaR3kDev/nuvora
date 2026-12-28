import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm, useWatch } from 'react-hook-form';
import * as z from 'zod';

import type { Account } from '~/entities/account';
import { type Debt, type DebtKind, debtSchema, deleteDebt, saveDebt } from '~/entities/debt';
import { today, useMoney, useRecordId } from '~/shared/lib';
import {
  FormActions,
  FormChoices,
  FormDateField,
  FormMoneyField,
  FormOptionalDateField,
  FormTextField,
} from '~/shared/ui';

import { AccountChoice } from './account-choice';

type Props = {
  debt?: Debt;
  initialKind: DebtKind;
  accounts: Account[];
  onDone: () => void;
  /** Its own screen has nothing left to show. */
  onDeleted: () => void;
};

const kindOptions = [
  { value: 'owe', label: 'Debo' },
  { value: 'lent', label: 'Me deben' },
] as const;

/** An empty date means "without one". */
const formSchema = z.preprocess((values) => {
  const { dueDate, ...input } = values as { dueDate: string };
  return { ...input, dueDate: dueDate || null };
}, debtSchema) as unknown as z.ZodType<z.output<typeof debtSchema>, FormValues>;

type FormValues = Omit<z.input<typeof debtSchema>, 'dueDate'> & { dueDate: string };

export function DebtForm({ debt, initialKind, accounts, onDone, onDeleted }: Props) {
  const id = useRecordId(debt?.id);
  const money = useMoney();
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      kind: debt?.kind ?? initialKind,
      person: debt?.person ?? '',
      amount: debt?.amount ?? 0,
      accountId: debt?.accountId ?? null,
      date: debt?.date ?? today(),
      dueDate: debt?.dueDate ?? '',
      note: debt?.note ?? '',
    },
  });
  const { control } = form;
  const kind = useWatch({ control, name: 'kind' });
  const { field: account, fieldState } = useController({ control, name: 'accountId' });

  return (
    <>
      <FormMoneyField control={control} name="amount" label="Valor" large autoFocus={!debt} />
      <FormChoices control={control} name="kind" label="Tipo" options={kindOptions} segmented />
      <FormTextField
        control={control}
        name="person"
        label={kind === 'owe' ? '¿A quién le debes?' : '¿Quién te debe?'}
        placeholder="Ej. Laura, o Banco"
        maxLength={40}
      />
      <AccountChoice
        label={
          kind === 'owe' ? '¿A qué cuenta llegó el dinero?' : '¿De qué cuenta salió el dinero?'
        }
        hint="Con «Ninguna» no cambia ningún saldo. Úsala si la deuda es de antes."
        error={fieldState.error?.message}
        accounts={accounts}
        value={account.value}
        onChange={account.onChange}
      />
      <FormDateField control={control} name="date" label="¿Cuándo fue?" />
      <FormOptionalDateField control={control} name="dueDate" label="Fecha para pagar (opcional)" />
      <FormTextField
        control={control}
        name="note"
        label="Nota (opcional)"
        placeholder="Ej. Para el arreglo de la moto"
        maxLength={120}
      />
      <FormActions
        form={form}
        onSave={(input) => saveDebt(id, !debt, input)}
        savedMessage={(input) => ({
          title: input.kind === 'owe' ? 'Deuda guardada' : 'Préstamo guardado',
          detail: `${money(input.amount)}, ${input.person}`,
        })}
        deletion={
          debt && {
            title: `¿Eliminar la deuda con «${debt.person}»?`,
            detail:
              'También se eliminan sus abonos, y los saldos de tus cuentas se corrigen solos.',
            deleted: 'Deuda eliminada',
            run: () => deleteDebt(id),
            onDeleted,
          }
        }
        onDone={onDone}
      />
    </>
  );
}

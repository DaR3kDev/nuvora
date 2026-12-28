import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import type { Account } from '~/entities/account';
import { deleteTransfer, saveTransfer, type Transfer, transferSchema } from '~/entities/transfer';
import { formatMoney, today, useMoney, useRecordId } from '~/shared/lib';
import {
  Choices,
  FormActions,
  FormChoices,
  FormDateField,
  FormMoneyField,
  FormTextField,
} from '~/shared/ui';

type Side = 'fromAccountId' | 'toAccountId';
type OtherType = 'expense' | 'income';

type Props = {
  transfer?: Transfer;
  initialAmount?: number;
  accounts: Account[];
  /** Changes to the form of an income or expense, with what was already written. */
  onOtherType?: (type: OtherType, amount: number) => void;
  onDone: () => void;
};

const typeOptions = [
  { value: 'expense', label: 'Gasto' },
  { value: 'income', label: 'Ingreso' },
  { value: 'transfer', label: 'Transferir' },
] as const;

export function TransferForm({
  transfer,
  initialAmount = 0,
  accounts,
  onOtherType,
  onDone,
}: Props) {
  const id = useRecordId(transfer?.id);
  const money = useMoney();
  const nameOf = (accountId: string) => accounts.find((one) => one.id === accountId)?.name ?? '';
  const form = useForm({
    resolver: zodResolver(transferSchema),
    defaultValues: {
      amount: transfer?.amount ?? initialAmount,
      fromAccountId: transfer?.fromAccountId ?? '',
      toAccountId: transfer?.toAccountId ?? '',
      date: transfer?.date ?? today(),
      note: transfer?.note ?? '',
    },
  });
  const { control, getValues, setValue } = form;
  const [amount, fromId] = useWatch({ control, name: ['amount', 'fromAccountId'] });
  const from = accounts.find((account) => account.id === fromId);
  const options = accounts.map(({ id: value, name }) => ({ value, label: name }));
  const targets = options.filter(({ value }) => value !== fromId);

  /** With only two accounts, choosing one decides the other. */
  function fixOther(chosen: Side, other: Side) {
    const id = getValues(chosen);
    const others = accounts.filter((account) => account.id !== id);
    if (others.length === 1) setValue(other, others[0].id);
    else if (getValues(other) === id) setValue(other, '');
  }

  return (
    <>
      <FormMoneyField
        control={control}
        name="amount"
        label="Valor"
        large
        autoFocus={!transfer && initialAmount === 0}
      />
      {onOtherType && (
        <Choices
          label="Tipo"
          options={typeOptions}
          value="transfer"
          onChange={(next) => next !== 'transfer' && onOtherType(next, amount)}
          segmented
        />
      )}
      <FormChoices
        control={control}
        name="fromAccountId"
        label="Desde"
        hint={from && `Tiene ${formatMoney(from.balance - from.reserved)} fuera de cajitas.`}
        options={options}
        onChanged={() => fixOther('fromAccountId', 'toAccountId')}
      />
      <FormChoices
        control={control}
        name="toAccountId"
        label="Hacia"
        options={targets}
        onChanged={() => fixOther('toAccountId', 'fromAccountId')}
      />
      <FormDateField control={control} name="date" />
      <FormTextField
        control={control}
        name="note"
        label="Nota (opcional)"
        placeholder="Ej. Retiro del cajero"
        maxLength={120}
      />
      <FormActions
        form={form}
        saveLabel={transfer ? 'Guardar' : 'Transferir'}
        onSave={(input) => saveTransfer(id, !transfer, input)}
        savedMessage={(input) => ({
          title: 'Transferencia guardada',
          detail: `${money(input.amount)} de ${nameOf(input.fromAccountId)} a ${nameOf(input.toAccountId)}`,
        })}
        deletion={
          transfer && {
            title: '¿Eliminar esta transferencia?',
            detail: 'El saldo de las dos cuentas se corrige solo',
            deleted: 'Transferencia eliminada',
            run: () => deleteTransfer(id),
          }
        }
        onDone={onDone}
      />
    </>
  );
}

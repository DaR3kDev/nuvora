import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';

import type { Account } from '~/entities/account';
import {
  type Debt,
  type DebtPayment,
  debtPaymentSchema,
  deleteDebtPayment,
  leftOf,
  saveDebtPayment,
} from '~/entities/debt';
import { today, useMoney, useRecordId } from '~/shared/lib';
import { FormActions, FormDateField, FormMoneyField } from '~/shared/ui';

import { AccountChoice } from './account-choice';

type Props = { debt: Debt; payment?: DebtPayment; accounts: Account[]; onDone: () => void };

export function PaymentForm({ debt, payment, accounts, onDone }: Props) {
  const id = useRecordId(payment?.id);
  const money = useMoney();
  // The saved amount is being replaced, so it is free again.
  const left = leftOf(debt) + (payment?.amount ?? 0);
  // The one of the debt, unless it is archived by now.
  const usual = accounts.some(({ id: one }) => one === debt.accountId) ? debt.accountId : null;
  const form = useForm({
    resolver: zodResolver(debtPaymentSchema),
    defaultValues: {
      amount: payment?.amount ?? 0,
      accountId: payment ? payment.accountId : usual,
      date: payment?.date ?? today(),
    },
  });
  const { control } = form;
  const { field: account, fieldState } = useController({ control, name: 'accountId' });
  const owe = debt.kind === 'owe';

  return (
    <>
      <FormMoneyField
        control={control}
        name="amount"
        label="Valor del abono"
        hint={`Quedan ${money(left)} por pagar`}
        large
        autoFocus={!payment}
      />
      <AccountChoice
        label={owe ? '¿De qué cuenta sale?' : '¿A qué cuenta llega?'}
        hint="Con «Ninguna» no cambia ningún saldo."
        error={fieldState.error?.message}
        accounts={accounts}
        value={account.value}
        onChange={account.onChange}
      />
      <FormDateField control={control} name="date" />
      <FormActions
        form={form}
        onSave={(input) => saveDebtPayment(debt.id, id, !payment, input)}
        savedMessage={({ amount }) => ({
          title: amount === left ? 'Deuda pagada' : 'Abono guardado',
          detail: owe ? `${money(amount)} a ${debt.person}` : `${money(amount)} de ${debt.person}`,
        })}
        deletion={
          payment && {
            title: '¿Eliminar este abono?',
            detail: 'El saldo de la cuenta se corrige solo.',
            deleted: 'Abono eliminado',
            run: () => deleteDebtPayment(debt.id, id),
          }
        }
        onDone={onDone}
      />
    </>
  );
}

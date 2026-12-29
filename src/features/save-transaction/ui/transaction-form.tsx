import { zodResolver } from '@hookform/resolvers/zod';
import { useRef } from 'react';
import { useController, useForm, useWatch } from 'react-hook-form';

import type { Account } from '~/entities/account';
import { type Category, categoryOptions, movementTypeOptions } from '~/entities/category';
import {
  createTransaction,
  deleteTransaction,
  type Transaction,
  transactionSchema,
  updateTransaction,
} from '~/entities/transaction';
import { today, useMoney, useRecordId } from '~/shared/lib';
import { setPreferences } from '~/shared/preferences';
import {
  Choices,
  FormActions,
  FormChoices,
  FormDateField,
  FormMoneyField,
  FormTextField,
  toOptions,
} from '~/shared/ui';

import type { Frequent } from '../model/frequent';
import { useFrequent, useMostUsed } from '../model/use-most-used';
import { usualAccount } from '../model/usual-account';
import { BudgetHint } from './budget-hint';
import { FrequentChoices } from './frequent-choices';
import { InstallmentsField } from './installments-field';
import { PartHint } from './part-hint';

type Props = {
  transaction?: Transaction;
  /** Of a new one. */
  initialType?: Transaction['type'];
  initialAmount?: number;
  /** Changes to the form of a transfer, with what was already written. */
  onTransfer?: (amount: number) => void;
  accounts: Account[];
  categories: Category[];
  onDone: () => void;
};

const transferOption = { value: 'transfer', label: 'Transferir' } as const;

export function TransactionForm({
  transaction,
  initialType = 'expense',
  initialAmount = 0,
  onTransfer,
  accounts,
  categories,
  onDone,
}: Props) {
  const id = useRecordId(transaction?.id);
  const money = useMoney();
  const usual = useMostUsed(categories);
  const frequent = useFrequent(accounts, categories);
  /** The last one stayed on the phone. */
  const waiting = useRef(false);
  /** "$ 45.000 en Mercado" */
  const describe = (movement: { amount: number; categoryId: string }) => {
    const category = categories.find((one) => one.id === movement.categoryId);
    return category ? `${money(movement.amount)} en ${category.name}` : money(movement.amount);
  };
  const form = useForm({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: transaction?.type ?? initialType,
      amount: transaction?.amount ?? initialAmount,
      accountId: transaction?.accountId ?? usualAccount(accounts),
      categoryId: transaction?.categoryId ?? '',
      date: transaction?.date ?? today(),
      note: transaction?.note ?? '',
      installments: transaction?.installments ?? 1,
    },
  });
  const { control, setValue } = form;
  const [type, date, amount, categoryId, accountId] = useWatch({
    control,
    name: ['type', 'date', 'amount', 'categoryId', 'accountId'],
  });
  const { field: installments } = useController({ control, name: 'installments' });
  const withCard =
    type === 'expense' && accounts.find(({ id: one }) => one === accountId)?.type === 'card';

  /** The date stays: it can be from another day. */
  function fill({ amount, categoryId, accountId, note }: Frequent) {
    const values = { amount, categoryId, accountId, note, installments: 1 };
    for (const [name, value] of Object.entries(values)) {
      setValue(name as keyof typeof values, value, { shouldDirty: true, shouldValidate: true });
    }
  }

  return (
    <>
      <FormMoneyField
        control={control}
        name="amount"
        label="Valor"
        large
        autoFocus={!transaction && initialAmount === 0}
      />
      <Choices
        label="Tipo"
        options={onTransfer ? [...movementTypeOptions, transferOption] : movementTypeOptions}
        value={type}
        onChange={(next) => {
          if (next === 'transfer') return onTransfer?.(amount);
          if (next === type) return;
          setValue('type', next);
          setValue('categoryId', '');
        }}
        segmented
      />
      {!transaction && type === 'expense' && frequent.length > 0 && (
        <FrequentChoices frequent={frequent} onChoose={fill} />
      )}
      <FormChoices
        control={control}
        name="categoryId"
        label="Categoría"
        grid
        options={categoryOptions(usual.filter((category) => category.type === type))}
      />
      {type === 'expense' && (
        <>
          <PartHint
            saved={transaction}
            categories={categories}
            categoryId={categoryId}
            amount={amount}
            date={date}
          />
          <BudgetHint saved={transaction} categoryId={categoryId} amount={amount} date={date} />
        </>
      )}
      <FormChoices
        control={control}
        name="accountId"
        label="Cuenta"
        options={toOptions(accounts)}
      />
      {withCard && (
        <InstallmentsField
          count={installments.value ?? 1}
          amount={amount}
          onChange={installments.onChange}
        />
      )}
      <FormDateField control={control} name="date" />
      <FormTextField
        control={control}
        name="note"
        label="Nota (opcional)"
        placeholder="Ej. Almuerzo con Laura"
        maxLength={120}
      />
      <FormActions
        form={form}
        onSave={async (input) => {
          const saved = withCard ? input : { ...input, installments: 1 };
          if (transaction) return updateTransaction(id, saved);
          const category = categories.find((one) => one.id === input.categoryId);
          waiting.current = await createTransaction(id, saved, category?.name ?? 'Movimiento');
          setPreferences({ lastAccountId: input.accountId });
        }}
        savedMessage={(input) => ({
          title: input.type === 'income' ? 'Ingreso guardado' : 'Gasto guardado',
          detail: waiting.current ? 'Se enviará cuando haya conexión' : describe(input),
        })}
        deletion={
          transaction && {
            title:
              transaction.type === 'income' ? '¿Eliminar este ingreso?' : '¿Eliminar este gasto?',
            detail: `${describe(transaction)}. El saldo de la cuenta se corrige solo.`,
            deleted: transaction.type === 'income' ? 'Ingreso eliminado' : 'Gasto eliminado',
            run: () => deleteTransaction(id),
          }
        }
        onDone={onDone}
      />
    </>
  );
}

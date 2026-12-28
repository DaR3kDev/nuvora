import * as z from 'zod';
import { isDay, rangeOf } from '~/shared/lib/date';
import { amountSchema, nameSchema, noteSchema } from '~/shared/lib/fields';
import { newestFirst } from '~/shared/lib/lists';

/** `owe` is money the user has to give back. `lent` is money they are owed. */
export const debtKinds = ['owe', 'lent'] as const;
export type DebtKind = (typeof debtKinds)[number];

const day = z.string('Escribe la fecha.').refine(isDay, 'Escribe la fecha como AAAA-MM-DD.');
/** `null` when the money did not go through any account, or it was before using Nuvora. */
const accountId = z.string().min(1, 'Elige una cuenta.').nullable();

/** Checked by the form before sending and by the API before saving. */
export const debtSchema = z
  .object({
    kind: z.enum(debtKinds, 'Elige si debes o te deben.'),
    person: nameSchema('Escribe con quién es la deuda.'),
    amount: amountSchema,
    accountId,
    date: day,
    dueDate: day.nullable(),
    note: noteSchema.default(''),
  })
  .refine(({ date, dueDate }) => dueDate === null || dueDate >= date, {
    path: ['dueDate'],
    message: 'La fecha para pagar no puede ser antes de la deuda.',
  });
export type DebtInput = z.infer<typeof debtSchema>;

export const debtPaymentSchema = z.object({ amount: amountSchema, accountId, date: day });
export type DebtPaymentInput = z.infer<typeof debtPaymentSchema>;
export type DebtPayment = DebtPaymentInput & { id: string };

/** `payments` come from the newest. */
export type Debt = DebtInput & { id: string; paid: number; payments: DebtPayment[] };

export const leftOf = ({ amount, paid }: Pick<Debt, 'amount' | 'paid'>) => amount - paid;

type Entry = {
  id: string;
  debtId: string;
  title: string;
  date: string /** With its sign. */;
  change: number;
};

/** What the debts moved in an account in a month, from the newest. */
export function debtEntries(debts: Debt[], accountId: string, month: string): Entry[] {
  const [first, last] = rangeOf(month);
  return debts
    .flatMap((debt): (Entry & { accountId: string | null })[] => {
      const { id: debtId, kind, person } = debt;
      const sign = kind === 'owe' ? 1 : -1;
      return [
        {
          id: debtId,
          debtId,
          title: kind === 'owe' ? `Te prestó ${person}` : `Le prestaste a ${person}`,
          date: debt.date,
          change: sign * debt.amount,
          accountId: debt.accountId,
        },
        ...debt.payments.map((payment) => ({
          id: payment.id,
          debtId,
          title: kind === 'owe' ? `Le pagaste a ${person}` : `Te pagó ${person}`,
          date: payment.date,
          change: -sign * payment.amount,
          accountId: payment.accountId,
        })),
      ];
    })
    .filter((entry) => entry.accountId === accountId && entry.date >= first && entry.date <= last)
    .sort(newestFirst);
}

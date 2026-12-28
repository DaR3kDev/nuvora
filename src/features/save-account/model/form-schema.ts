import * as z from 'zod';

import { type Account, accountFields, bothDays, hasBothDays } from '~/entities/account';

/** Empty means "without one". What is not a day is left for the schema of the API to explain. */
const dayField = (field: typeof accountFields.shape.cutoffDay) =>
  z
    .string()
    .transform((text) => (text.trim() ? Number(text) : null))
    .pipe(field.unwrap());

/** The form asks for the amount and its sign apart, because number pads have no minus key. */
export const formSchema = accountFields
  .extend({
    sign: z.enum(['positive', 'negative']),
    creditLimit: z
      .number()
      .transform((limit) => limit || null)
      .pipe(accountFields.shape.creditLimit.unwrap()),
    cutoffDay: dayField(accountFields.shape.cutoffDay),
    paymentDay: dayField(accountFields.shape.paymentDay),
  })
  .refine(hasBothDays, bothDays)
  .transform(({ sign, ...input }) => ({
    ...input,
    // `0 * -1` is -0, which would be shown and compared differently.
    initialBalance:
      sign === 'negative' && input.initialBalance > 0
        ? -input.initialBalance
        : input.initialBalance,
  }));

export type AccountValues = z.input<typeof formSchema>;

export const fromAccount = (account?: Account): AccountValues => ({
  name: account?.name ?? '',
  type: account?.type ?? 'cash',
  initialBalance: Math.abs(account?.initialBalance ?? 0),
  sign: (account?.initialBalance ?? 0) < 0 ? 'negative' : 'positive',
  creditLimit: account?.creditLimit ?? 0,
  cutoffDay: account?.cutoffDay ? String(account.cutoffDay) : '',
  paymentDay: account?.paymentDay ? String(account.paymentDay) : '',
});

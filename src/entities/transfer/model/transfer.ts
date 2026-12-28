import * as z from 'zod';
import { amountSchema, chosenSchema, daySchema, noteSchema } from '~/shared/lib/fields';

/** Checked by the form before sending and by the API before saving. */
export const transferSchema = z
  .object({
    amount: amountSchema,
    fromAccountId: chosenSchema('Elige de qué cuenta sale.'),
    toAccountId: chosenSchema('Elige a qué cuenta llega.'),
    date: daySchema,
    note: noteSchema.default(''),
  })
  .refine(({ fromAccountId, toAccountId }) => fromAccountId !== toAccountId, {
    path: ['toAccountId'],
    message: 'Elige dos cuentas distintas.',
  });
export type TransferInput = z.infer<typeof transferSchema>;

export type Transfer = TransferInput & { id: string; fromName: string; toName: string };

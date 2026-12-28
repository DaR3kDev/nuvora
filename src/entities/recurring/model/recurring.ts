import * as z from 'zod';
import { type Transaction, transactionSchema } from '~/entities/transaction/@x/recurring';

export const frequencies = ['weekly', 'fortnight', 'monthly', 'yearly'] as const;
export type Frequency = (typeof frequencies)[number];

/** Its `date` is the next one to record. */
export const recurringSchema = transactionSchema.omit({ installments: true }).extend({
  frequency: z.enum(frequencies, 'Elige cada cuánto se repite.'),
  /** Paused ones record nothing, and do not catch up later. */
  active: z.boolean(),
});
export type RecurringInput = z.infer<typeof recurringSchema>;

export type Recurring = Omit<Transaction, 'installments'> &
  Pick<RecurringInput, 'frequency' | 'active'> & {
    /** Sets the day it falls on. See `nextDate`. */
    startDate: string;
  };

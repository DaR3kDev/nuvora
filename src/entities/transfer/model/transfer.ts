import * as z from 'zod';
import { isDay } from '~/shared/lib/date';
import { MAX_AMOUNT } from '~/shared/lib/money';

/** Checked by the form before sending and by the API before saving. */
export const transferSchema = z
  .object({
    amount: z
      .int('El valor debe ser un número entero.')
      .min(1, 'Escribe un valor mayor que cero.')
      .max(MAX_AMOUNT, 'El valor es demasiado grande.'),
    fromAccountId: z.string('Elige de qué cuenta sale.').min(1, 'Elige de qué cuenta sale.'),
    toAccountId: z.string('Elige a qué cuenta llega.').min(1, 'Elige a qué cuenta llega.'),
    date: z
      .string('Escribe la fecha.')
      .refine(isDay, 'Escribe la fecha como AAAA-MM-DD, por ejemplo 2026-01-31.'),
    note: z.string().trim().max(120, 'La nota admite máximo 120 caracteres.').default(''),
  })
  .refine(({ fromAccountId, toAccountId }) => fromAccountId !== toAccountId, {
    path: ['toAccountId'],
    message: 'Elige dos cuentas distintas.',
  });
export type TransferInput = z.infer<typeof transferSchema>;

export type Transfer = TransferInput & { id: string; fromName: string; toName: string };

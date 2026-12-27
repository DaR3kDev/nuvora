import * as z from 'zod';
import type { CategoryIcon, MovementType } from '~/entities/category/@x/transaction';
import { isDay } from '~/shared/lib/date';
import { MAX_AMOUNT } from '~/shared/lib/money';

// Listed here because importing the values from `category` would load its components on the server.
const types = ['income', 'expense'] as const satisfies MovementType[];

/** Checked by the form before sending and by the API before saving. */
export const transactionSchema = z.object({
  type: z.enum(types, 'Elige si es un gasto o un ingreso.'),
  /** Whole pesos. The sign comes from `type`. */
  amount: z
    .int('El valor debe ser un número entero.')
    .min(1, 'Escribe un valor mayor que cero.')
    .max(MAX_AMOUNT, 'El valor es demasiado grande.'),
  categoryId: z.string('Elige una categoría.').min(1, 'Elige una categoría.'),
  accountId: z.string('Elige una cuenta.').min(1, 'Elige una cuenta.'),
  date: z
    .string('Escribe la fecha.')
    .refine(isDay, 'Escribe la fecha como AAAA-MM-DD, por ejemplo 2026-01-31.'),
  note: z.string().trim().max(120, 'La nota admite máximo 120 caracteres.').default(''),
});
export type TransactionInput = z.infer<typeof transactionSchema>;

export type Transaction = TransactionInput & {
  id: string;
  accountName: string;
  categoryName: string;
  categoryIcon: CategoryIcon;
};

/** What was found with a text. `count` can be more than the ones that come. */
export type TransactionSearch = {
  transactions: Transaction[];
  count: number;
  income: number;
  expense: number;
};

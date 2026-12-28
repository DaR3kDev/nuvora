import * as z from 'zod';
import type { CategoryIcon, MovementType } from '~/entities/category/@x/transaction';
import { amountSchema, chosenSchema, daySchema, noteSchema } from '~/shared/lib/fields';

// Listed here because importing the values from `category` would load its components on the server.
const types = ['income', 'expense'] as const satisfies MovementType[];

export const MAX_INSTALLMENTS = 48;

/** Checked by the form before sending and by the API before saving. */
export const transactionSchema = z.object({
  type: z.enum(types, 'Elige si es un gasto o un ingreso.'),
  /** Whole pesos. The sign comes from `type`. */
  amount: amountSchema,
  categoryId: chosenSchema('Elige una categoría.'),
  accountId: chosenSchema('Elige una cuenta.'),
  date: daySchema,
  note: noteSchema.default(''),
  /** Of a purchase with a credit card. Missing in what older versions of the app send. */
  installments: z
    .int('Las cuotas deben ser un número entero.')
    .min(1, 'Elige al menos una cuota.')
    .max(MAX_INSTALLMENTS, `Puedes elegir máximo ${MAX_INSTALLMENTS} cuotas.`)
    .optional(),
});
export type TransactionInput = z.infer<typeof transactionSchema>;

export const MAX_IMPORTED = 150;

/** Movements read from a file. `copy` tells apart the ones of the same file that are identical. */
export const importSchema = z.object({
  rows: z
    .array(
      transactionSchema.omit({ installments: true }).extend({ copy: z.int().min(0).max(5000) }),
    )
    .min(1, 'No hay movimientos para importar.')
    .max(MAX_IMPORTED, `Se importan máximo ${MAX_IMPORTED} movimientos a la vez.`),
});
export type ImportedRow = z.infer<typeof importSchema>['rows'][number];

/** The ones an import just added, to take them back. */
export const undoSchema = z.object({
  ids: z.array(z.string().startsWith('import_')).min(1).max(MAX_IMPORTED),
});

export type Transaction = TransactionInput & {
  id: string;
  accountName: string;
  categoryName: string;
  categoryIcon: CategoryIcon;
};

/** A transfer, as its own entity has it. */
type FoundTransfer = {
  id: string;
  amount: number;
  fromAccountId: string;
  toAccountId: string;
  date: string;
  note: string;
  fromName: string;
  toName: string;
};

export const searchKinds = ['expense', 'income', 'transfer'] as const;
export type SearchKind = (typeof searchKinds)[number];

/** What narrows a search. Each one is left out when it is not wanted. */
export type SearchFilters = {
  kind?: SearchKind;
  /** Days, both included. */
  from?: string;
  to?: string;
  /** Whole pesos, both included. */
  min?: number;
  max?: number;
};

/** What was found with a text. `count` can be more than the ones that come. */
export type TransactionSearch = {
  transactions: Transaction[];
  count: number;
  income: number;
  expense: number;
  /** Between accounts. Not in `count`. */
  transfers: FoundTransfer[];
};

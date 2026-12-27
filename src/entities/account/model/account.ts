import * as z from 'zod';
import { MAX_AMOUNT } from '~/shared/lib/money';

export const accountTypes = ['cash', 'bank', 'savings', 'card'] as const;
export type AccountType = (typeof accountTypes)[number];

export const accountTypeLabels: Record<AccountType, string> = {
  cash: 'Efectivo',
  bank: 'Banco',
  savings: 'Ahorros',
  card: 'Tarjeta de crédito',
};

/** Checked by the form before sending and by the API before saving. */
export const accountSchema = z.object({
  name: z
    .string('Escribe un nombre para la cuenta.')
    .trim()
    .min(1, 'Escribe un nombre para la cuenta.')
    .max(40, 'El nombre admite máximo 40 caracteres.'),
  type: z.enum(accountTypes, 'Elige un tipo de cuenta.'),
  /** Whole pesos. Negative when the account starts in debt. */
  initialBalance: z
    .int('El saldo inicial debe ser un número entero.')
    .min(-MAX_AMOUNT, 'El saldo inicial es demasiado grande.')
    .max(MAX_AMOUNT, 'El saldo inicial es demasiado grande.'),
});
export type AccountInput = z.infer<typeof accountSchema>;

/** `balance` is the initial balance plus income minus expenses. Pockets hold `reserved` of it. */
export type Account = AccountInput & { id: string; balance: number; reserved: number };

import * as z from 'zod';
import { nameSchema } from '~/shared/lib/fields';
import { MAX_AMOUNT } from '~/shared/lib/money';

export const accountTypes = ['cash', 'bank', 'savings', 'card'] as const;
export type AccountType = (typeof accountTypes)[number];

export const accountTypeLabels: Record<AccountType, string> = {
  cash: 'Efectivo',
  bank: 'Banco',
  savings: 'Ahorros',
  card: 'Tarjeta de crédito',
};

const day = (message: string) => z.int(message).min(1, message).max(31, message).nullable();

export const accountFields = z.object({
  name: nameSchema('Escribe un nombre para la cuenta.'),
  type: z.enum(accountTypes, 'Elige un tipo de cuenta.'),
  /** Whole pesos. Negative when the account starts in debt. */
  initialBalance: z
    .int('El saldo inicial debe ser un número entero.')
    .min(-MAX_AMOUNT, 'El saldo inicial es demasiado grande.')
    .max(MAX_AMOUNT, 'El saldo inicial es demasiado grande.'),
  // Only for credit cards. Missing in what older versions of the app send: they change nothing.
  creditLimit: z
    .int('El cupo debe ser un número entero.')
    .min(1, 'Escribe un cupo mayor que cero.')
    .max(MAX_AMOUNT, 'El cupo es demasiado grande.')
    .nullable()
    .optional(),
  cutoffDay: day('Escribe un día de corte entre 1 y 31.').optional(),
  paymentDay: day('Escribe un día de pago entre 1 y 31.').optional(),
});

/** One day without the other cannot tell what to pay. */
export const hasBothDays = ({
  cutoffDay,
  paymentDay,
}: Pick<z.infer<typeof accountFields>, 'cutoffDay' | 'paymentDay'>) =>
  (cutoffDay ?? null) === null ? (paymentDay ?? null) === null : (paymentDay ?? null) !== null;
export const bothDays = {
  path: ['paymentDay'],
  message: 'Escribe los dos días, el de corte y el de pago, o ninguno.',
};

/** Checked by the form before sending and by the API before saving. */
export const accountSchema = accountFields
  .refine(hasBothDays, bothDays)
  .transform((account) =>
    account.type === 'card'
      ? account
      : { ...account, creditLimit: null, cutoffDay: null, paymentDay: null },
  );
export type AccountInput = z.infer<typeof accountSchema>;

/** `balance` is the initial balance plus income minus expenses. Pockets hold `reserved` of it. */
export type Account = Omit<AccountInput, 'creditLimit' | 'cutoffDay' | 'paymentDay'> & {
  id: string;
  balance: number;
  reserved: number;
  archived: boolean;
  creditLimit: number | null;
  cutoffDay: number | null;
  paymentDay: number | null;
};

export const accountStatusSchema = z.object({ archived: z.boolean() });

/** The ones to choose from, and those a record already has even if they are archived. */
export const usableAccounts = (accounts: Account[], ...used: (string | null | undefined)[]) =>
  accounts.filter(({ id, archived }) => !archived || used.includes(id));

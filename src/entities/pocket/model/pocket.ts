import * as z from 'zod';
import { isDay } from '~/shared/lib/date';
import { amountSchema, chosenSchema, nameSchema } from '~/shared/lib/fields';
import { percentSchema } from '~/shared/lib/percent';

export const pocketStatuses = ['active', 'paused', 'completed', 'archived'] as const;
export type PocketStatus = (typeof pocketStatuses)[number];

export const pocketStatusLabels: Record<PocketStatus, string> = {
  active: 'Activa',
  paused: 'En pausa',
  completed: 'Completada',
  archived: 'Archivada',
};

/** Checked by the form before sending and by the API before saving. */
export const pocketSchema = z
  .object({
    name: nameSchema('Escribe un nombre para la cajita.'),
    description: z.string().trim().max(200, 'La descripción admite máximo 200 caracteres.'),
    /** Fixed once the pocket exists: its money lives in this account. */
    accountId: chosenSchema('Elige una cuenta.'),
    goalAmount: amountSchema.nullable(),
    deadline: z
      .string()
      .refine(isDay, 'Escribe la fecha como AAAA-MM-DD, por ejemplo 2026-12-31.')
      .nullable(),
    /** Monthly contribution. */
    autoAmount: amountSchema.nullable(),
    /** Up to 28 so that every month has the day. */
    autoDay: z
      .int('Escribe un día entre 1 y 28.')
      .min(1, 'Escribe un día entre 1 y 28.')
      .max(28, 'Escribe un día entre 1 y 28.')
      .nullable(),
    incomePercent: percentSchema(0),
  })
  .refine(({ autoAmount, autoDay }) => autoAmount === null || autoDay !== null, {
    path: ['autoDay'],
    message: 'Elige qué día del mes se hace el aporte.',
  })
  .refine(({ autoAmount, autoDay }) => autoDay === null || autoAmount !== null, {
    path: ['autoAmount'],
    message: 'Escribe cuánto se aporta cada mes.',
  });
export type PocketInput = z.infer<typeof pocketSchema>;

export const pocketStatusSchema = z.object({
  status: z.enum(pocketStatuses, 'Elige un estado válido.'),
});

export type Pocket = PocketInput & {
  id: string;
  status: PocketStatus;
  accountName: string;
  /** Sum of its movements. */
  balance: number;
};

/** How much of the goal is saved, from 0 to 100. Only a complete goal reaches 100. */
export const goalPercent = (balance: number, goalAmount: number) =>
  Math.min(100, Math.floor((balance / goalAmount) * 100));

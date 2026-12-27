import * as z from 'zod';
import { MAX_AMOUNT } from '~/shared/lib/money';

const common = {
  amount: z
    .int('El valor debe ser un número entero.')
    .min(1, 'Escribe un valor mayor que cero.')
    .max(MAX_AMOUNT, 'El valor es demasiado grande.'),
  note: z.string().trim().max(120, 'La nota admite máximo 120 caracteres.'),
};
const pocketId = z.string('Elige una cajita.').min(1, 'Elige una cajita.');

/** Checked by the form before sending and by the API before saving. */
export const pocketMovementSchema = z.discriminatedUnion(
  'type',
  [
    z.object({ type: z.literal('deposit'), toPocketId: pocketId, ...common }),
    z.object({ type: z.literal('withdrawal'), fromPocketId: pocketId, ...common }),
    z.object({
      type: z.literal('transfer'),
      fromPocketId: pocketId,
      toPocketId: pocketId,
      ...common,
    }),
  ],
  'Elige si aportas, retiras o trasladas.',
);
export type PocketMovementInput = z.infer<typeof pocketMovementSchema>;
export type PocketMovementType = PocketMovementInput['type'];

export type PocketMovement = {
  id: string;
  type: PocketMovementType;
  /** `reversal` undoes the share of an income that was later edited or deleted. */
  origin: 'manual' | 'schedule' | 'income' | 'reversal';
  amount: number;
  fromPocketId: string | null;
  toPocketId: string | null;
  fromName: string | null;
  toName: string | null;
  note: string;
  date: string;
};

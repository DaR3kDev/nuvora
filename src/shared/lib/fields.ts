import * as z from 'zod';

import { isDay } from './date';
import { MAX_AMOUNT } from './money';

// What several records have in common, checked in the same way in all of them.

/** Whole pesos, more than zero. */
export const amountSchema = z
  .int('El valor debe ser un número entero.')
  .min(1, 'Escribe un valor mayor que cero.')
  .max(MAX_AMOUNT, 'El valor es demasiado grande.');

/** `missing` says what to write. */
export const nameSchema = (missing: string, max = 40) =>
  z.string(missing).trim().min(1, missing).max(max, `El nombre admite máximo ${max} caracteres.`);

export const noteSchema = z.string().trim().max(120, 'La nota admite máximo 120 caracteres.');

/** Of something that has to be chosen from a list. `missing` says what to choose. */
export const chosenSchema = (missing: string) => z.string(missing).min(1, missing);

/** Day of a movement, as YYYY-MM-DD. */
export const daySchema = z
  .string('Escribe la fecha.')
  .refine(isDay, 'Escribe la fecha como AAAA-MM-DD, por ejemplo 2026-01-31.');

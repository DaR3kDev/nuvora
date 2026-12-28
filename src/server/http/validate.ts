import * as z from 'zod';
import { HttpError } from './route';

/** Returns the parsed value, or answers 400 with the first problem found. */
export function parse<T extends z.ZodType>(schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value);
  if (!result.success) throw new HttpError(400, result.error.issues[0].message);
  return result.data;
}

/**
 * Reads the id the client chose for a new record. Sending the same request twice carries the same
 * id, so the second one finds the record already there instead of repeating the operation.
 */
export function parseNewId(value: unknown) {
  return parse(z.object({ id: z.uuid('Falta el identificador de la operación.') }), value).id;
}

/**
 * A repeated request must carry the same data as the record it already created. Otherwise the user
 * changed the form after a save whose answer got lost, and ignoring that would hide the change.
 */
export function checkSameRecord(existing: Record<string, unknown>, input: Record<string, unknown>) {
  if (Object.keys(input).some((key) => existing[key] !== input[key])) {
    throw new HttpError(409, 'Esto ya se había guardado con otros datos. Revísalo en la lista.');
  }
}

type Saved = Record<string, unknown> & { userId: string | null };

/**
 * Whether a record with the id of a new one is there because this same request already created it.
 * The id of another user's record answers as any other that does not exist.
 */
export function wasSaved(
  existing: Saved | undefined,
  userId: string,
  input: Record<string, unknown>,
  notFound: () => HttpError,
) {
  if (!existing) return false;
  if (existing.userId !== userId) throw notFound();
  checkSameRecord(existing, input);
  return true;
}

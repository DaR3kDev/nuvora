import { and, or, type SQL, type SQLWrapper, sql } from 'drizzle-orm';
import * as z from 'zod';
import { searchKinds } from '~/entities/transaction/model/transaction';
import { isDay } from '~/shared/lib/date';

const day = z.string().refine(isDay, 'Escribe la fecha como AAAA-MM-DD.');
const amount = z.coerce.number().int('Escribe un valor entero.').min(0, 'Escribe un valor válido.');

/** The filters as they come in the address, and the text. Something has to be asked for. */
export const searchSchema = z
  .object({
    text: z.string().trim().max(60, 'Busca con menos de 60 caracteres.').default(''),
    kind: z.enum(searchKinds, 'Ese tipo de movimiento no existe.').optional(),
    from: day.optional(),
    to: day.optional(),
    min: amount.optional(),
    max: amount.optional(),
  })
  .refine(
    ({ text, ...filters }) =>
      text !== '' || Object.values(filters).some((one) => one !== undefined),
    'Escribe qué quieres buscar.',
  );
export type Search = z.infer<typeof searchSchema>;

/** Without accents or capitals, so "cafe" finds "Café". SQLite only knows the ones of English. */
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const accented = 'áéíóúüñÁÉÍÓÚÜÑ';

type Columns = { text: SQL; amount: SQLWrapper; date: SQLWrapper };

/** Every word has to appear. One with digits can also be the amount, written with dots or not. */
export function matches({ text, from, to, min, max }: Search, columns: Columns) {
  const searched = [...accented].reduce<SQL>(
    (inside, letter) =>
      sql`REPLACE(${inside}, ${sql.raw(`'${letter}'`)}, ${sql.raw(`'${fold(letter)}'`)})`,
    sql`LOWER(${columns.text})`,
  );
  // The app writes "$ 50.000": the sign and its number are one word.
  const words = fold(text)
    .replace(/\$\s+(?=\d)/g, '$')
    .split(/\s+/)
    .filter(Boolean);
  return and(
    ...words.map((word) => {
      const digits = word.replace(/[$.]/g, '');
      const inText = sql`INSTR(${searched}, ${word}) > 0`;
      return /^\d{1,12}$/.test(digits)
        ? or(inText, sql`${columns.amount} = ${Number(digits)}`)
        : inText;
    }),
    from ? sql`${columns.date} >= ${from}` : undefined,
    to ? sql`${columns.date} <= ${to}` : undefined,
    min ? sql`${columns.amount} >= ${min}` : undefined,
    max ? sql`${columns.amount} <= ${max}` : undefined,
  );
}

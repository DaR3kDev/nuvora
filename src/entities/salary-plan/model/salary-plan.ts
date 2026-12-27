import * as z from 'zod';
import { formatMoney, MAX_AMOUNT } from '~/shared/lib/money';
import { formatPercent, percentSchema, shareOf, sumPercents } from '~/shared/lib/percent';

export const partKinds = ['spend', 'save'] as const;
/** `spend` is a limit not to go over. `save` is a goal to reach. */
export type PartKind = (typeof partKinds)[number];

export const MAX_PARTS = 10;

const salaryPartSchema = z.object({
  /** Chosen by the form. */
  id: z.uuid('Falta el identificador de la parte.'),
  name: z
    .string('Escribe un nombre.')
    .trim()
    .min(1, 'Escribe un nombre.')
    .max(30, 'El nombre admite máximo 30 caracteres.'),
  percent: percentSchema(1),
  kind: z.enum(partKinds, 'Elige si es para gastar o para ahorrar.'),
  /** Expense categories that count in this part. */
  categoryIds: z.array(z.string()),
  /** Pocket that counts in a `save` part. */
  pocketId: z.string().nullable(),
});
export type SalaryPart = z.infer<typeof salaryPartSchema>;

const hasRepeated = (values: string[]) => new Set(values).size < values.length;

/** Checked by the form before sending and by the API before saving. */
export const salaryPlanSchema = z.object({
  /** Monthly salary. `null` shares out the income registered each month instead. */
  salary: z
    .int('El valor debe ser un número entero.')
    .min(1, 'Escribe un valor mayor que cero.')
    .max(MAX_AMOUNT, 'El valor es demasiado grande.')
    .nullable(),
  parts: z
    .array(salaryPartSchema)
    .min(1, 'Agrega al menos una parte.')
    .max(MAX_PARTS, `Puedes tener máximo ${MAX_PARTS} partes.`)
    .superRefine((parts, context) => {
      const total = sumPercents(parts.map(({ percent }) => percent));
      const problem =
        total > 100
          ? `Las partes suman ${formatPercent(total)} %. El máximo es 100 %.`
          : hasRepeated(parts.map(({ name }) => name.toLowerCase()))
            ? 'Hay dos partes con el mismo nombre.'
            : hasRepeated(parts.map(({ id }) => id))
              ? 'Hay una parte repetida.'
              : hasRepeated(parts.flatMap(({ categoryIds }) => categoryIds))
                ? 'Una categoría solo puede estar en una parte.'
                : hasRepeated(parts.flatMap(({ pocketId }) => pocketId ?? []))
                  ? 'Una cajita solo puede estar en una parte.'
                  : null;
      if (problem) context.addIssue({ code: 'custom', message: problem });
    })
    // Only savings count the money of a pocket.
    .transform((parts) =>
      parts.map((part) => (part.kind === 'spend' ? { ...part, pocketId: null } : part)),
    ),
});
export type SalaryPlan = z.infer<typeof salaryPlanSchema>;

/**
 * Whole pesos for each percentage, in order. When they add up to 100, the last one takes what
 * rounding leaves over, so the amounts add up to `total`.
 */
export function splitSalary(total: number, percents: number[]): number[] {
  const amounts = percents.map((percent) => shareOf(total, percent));
  if (sumPercents(percents) === 100) {
    amounts[amounts.length - 1] += total - amounts.reduce((sum, amount) => sum + amount, 0);
  }
  return amounts;
}

type CategoryTotal = { id: string; name: string; total: number };

export type PartStatus = Pick<SalaryPart, 'id' | 'name' | 'kind'> & {
  /** What the plan gives to this part in the month. */
  assigned: number;
  /** Expenses of its categories, plus `pocketed`. */
  used: number;
  /** Net money moved this month to the pockets that count in it. */
  pocketed: number;
  /** Highest first. */
  categories: CategoryTotal[];
};

/** How the month is going: how full the part is, from 0 to 100, and what is left of it. */
export function partProgress({ kind, assigned, used }: PartStatus, money = formatMoney) {
  const left = assigned - used;
  const percent = assigned > 0 ? Math.min(100, (used / assigned) * 100) : used > 0 ? 100 : 0;
  const exceeded = kind === 'spend' && left < 0;
  const text =
    assigned === 0 && used === 0
      ? 'Sin dinero asignado'
      : kind === 'save' && left <= 0
        ? 'Meta cumplida'
        : exceeded
          ? `Te pasaste por ${money(-left)}`
          : `${kind === 'save' ? 'Faltan' : 'Quedan'} ${money(left)}`;
  return { percent, exceeded, text };
}

export type SalaryMonth = {
  /** `null` until the user chooses how to share out the salary. */
  plan: SalaryPlan | null;
  /** What was shared out: the fixed salary, or the income of the month. */
  total: number;
  /** In the order of the plan. */
  parts: PartStatus[];
  /** Money of the month that no part counts. */
  unassigned: Pick<PartStatus, 'used' | 'pocketed' | 'categories'>;
};

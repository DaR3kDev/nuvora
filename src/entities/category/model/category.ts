import * as z from 'zod';

export const movementTypes = ['income', 'expense'] as const;
export type MovementType = (typeof movementTypes)[number];

export const categoryIcons = [
  'work',
  'savings',
  'gift',
  'cart',
  'food',
  'transport',
  'home',
  'bills',
  'health',
  'education',
  'fun',
  'other',
] as const;
export type CategoryIcon = (typeof categoryIcons)[number];

/** Checked by the form before sending and by the API before saving. */
export const categorySchema = z
  .object({
    name: z
      .string('Escribe un nombre para la categoría.')
      .trim()
      .min(1, 'Escribe un nombre para la categoría.')
      .max(40, 'El nombre admite máximo 40 caracteres.'),
    type: z.enum(movementTypes, 'Elige si es un gasto o un ingreso.'),
    icon: z.enum(categoryIcons, 'Elige un icono.'),
    /** Part of the salary plan where its expenses count. `null` when it is in none. */
    salaryPartId: z.string('Elige una parte del salario.').nullable().default(null),
  })
  // Only expenses use up the salary.
  .transform((category) =>
    category.type === 'income' ? { ...category, salaryPartId: null } : category,
  );
export type CategoryInput = z.infer<typeof categorySchema>;

export type Category = CategoryInput & { id: string };

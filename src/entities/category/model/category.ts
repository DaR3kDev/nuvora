import * as z from 'zod';
import { nameSchema } from '~/shared/lib/fields';

export const movementTypes = ['income', 'expense'] as const;
export type MovementType = (typeof movementTypes)[number];

/** To choose one. The expenses go first: there are many more. */
export const movementTypeOptions = [
  { value: 'expense', label: 'Gasto' },
  { value: 'income', label: 'Ingreso' },
] as const;

/** The most common ones first. They are saved: do not rename them. */
export const categoryIcons = [
  'home',
  'bills',
  'cart',
  'food',
  'transport',
  'health',
  'clothes',
  'pets',
  'fun',
  'other',
  'power',
  'water',
  'internet',
  'phone',
  'rent',
  'repairs',
  'furniture',
  'laundry',
  'plants',
  'coffee',
  'snacks',
  'bread',
  'drinks',
  'sweets',
  'car',
  'motorbike',
  'bike',
  'fuel',
  'parking',
  'travel',
  'hotel',
  'beach',
  'medicine',
  'dentist',
  'glasses',
  'gym',
  'sports',
  'beauty',
  'baby',
  'love',
  'friends',
  'gift',
  'party',
  'donations',
  'streaming',
  'movies',
  'music',
  'books',
  'photos',
  'education',
  'tech',
  'jewelry',
  'subscriptions',
  'shipping',
  'work',
  'savings',
  'cash',
  'investments',
  'sales',
  'bank',
  'card',
  'taxes',
  'insurance',
] as const;
export type CategoryIcon = (typeof categoryIcons)[number];

/** Checked by the form before sending and by the API before saving. */
export const categorySchema = z
  .object({
    name: nameSchema('Escribe un nombre para la categoría.'),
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

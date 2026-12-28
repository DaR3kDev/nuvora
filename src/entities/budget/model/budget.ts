import * as z from 'zod';
import { formatMoney, MAX_AMOUNT } from '~/shared/lib/money';

/** Checked by the form before sending and by the API before saving. */
export const budgetSchema = z.object({
  limit: z
    .int('El tope debe ser un número entero.')
    .min(1, 'Escribe un tope mayor que cero.')
    .max(MAX_AMOUNT, 'El tope es demasiado grande.'),
});
export type BudgetInput = z.infer<typeof budgetSchema>;

/** The most to spend each month in a category, with its id and name, and what is spent so far. */
export type Budget = BudgetInput & { id: string; name: string; spent: number };

/** From this part of the limit on, it is worth a warning. */
const NEAR = 80;

function textOf(left: number, money: typeof formatMoney) {
  if (left === 0) return 'Llegaste al tope';
  return left < 0 ? `Te pasaste por ${money(-left)}` : `Quedan ${money(left)}`;
}

/** How the month is going: how full it is, from 0 to 100, and what is left. */
export function budgetProgress(
  { limit, spent }: Pick<Budget, 'limit' | 'spent'>,
  money = formatMoney,
) {
  const left = limit - spent;
  const percent = Math.min(100, (spent / limit) * 100);
  return {
    percent,
    left,
    exceeded: left < 0,
    near: left >= 0 && percent >= NEAR,
    text: textOf(left, money),
  };
}

/** What can be spent each day so that the money lasts, counting today. */
export const perDay = (left: number, daysLeft: number) =>
  left > 0 && daysLeft > 0 ? Math.floor(left / daysLeft) : 0;

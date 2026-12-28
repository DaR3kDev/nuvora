import type { CategoryIcon } from '~/entities/category/@x/summary';

export type CategoryTotal = { id: string; name: string; icon: CategoryIcon; total: number };

export type Summary = {
  /** Sum of every account today, whatever month is shown. */
  balance: number;
  /** Part of `balance` that is set aside in pockets. */
  reserved: number;
  accountCount: number;
  income: number;
  expense: number;
  /** Highest first. */
  expensesByCategory: CategoryTotal[];
};

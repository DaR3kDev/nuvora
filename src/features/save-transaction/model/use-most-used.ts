import { useState } from 'react';

import type { Account } from '~/entities/account';
import type { Category } from '~/entities/category';
import { useCurrentMonth } from '~/entities/session';
import { type Transaction, transactionsQuery } from '~/entities/transaction';
import { queryClient } from '~/shared/api';
import { shiftMonth } from '~/shared/lib';
import { usePreferences } from '~/shared/preferences';

import { frequentExpenses } from './frequent';

/** The movements of this month and the last, among what is already loaded. */
const recentOnes = (month: string) =>
  [month, shiftMonth(month, -1)].flatMap(
    (one) => queryClient.getQueryData<Transaction[]>(transactionsQuery(one).queryKey) ?? [],
  );

function countUses(movements: Transaction[]) {
  const uses = new Map<string, number>();
  for (const { categoryId } of movements) uses.set(categoryId, (uses.get(categoryId) ?? 0) + 1);
  return uses;
}

/** The usual ones first, unless the person prefers them by name. Counted once: they never change place while the form is open. */
export function useMostUsed(categories: Category[]) {
  const month = useCurrentMonth();
  const [uses] = useState(() => countUses(recentOnes(month)));
  const byUse = usePreferences(({ categoryOrder }) => categoryOrder === 'use');
  if (!byUse) return categories;
  return [...categories].sort((a, b) => (uses.get(b.id) ?? 0) - (uses.get(a.id) ?? 0));
}

/** The expenses of always, with an account and a category that can still be used. Also found once. */
export function useFrequent(accounts: Account[], categories: Category[]) {
  const month = useCurrentMonth();
  const [found] = useState(() => frequentExpenses(recentOnes(month)));
  return found.filter(
    ({ accountId, categoryId }) =>
      accounts.some(({ id }) => id === accountId) && categories.some(({ id }) => id === categoryId),
  );
}

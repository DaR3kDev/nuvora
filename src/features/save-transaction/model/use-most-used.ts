import { useState } from 'react';

import type { Category } from '~/entities/category';
import { useCurrentMonth } from '~/entities/session';
import { type Transaction, transactionsQuery } from '~/entities/transaction';
import { queryClient } from '~/shared/api';
import { shiftMonth } from '~/shared/lib';
import { usePreferences } from '~/shared/preferences';

/** How many movements of this month and the last each category has, among what is already loaded. */
function countUses(month: string) {
  const uses = new Map<string, number>();
  for (const one of [month, shiftMonth(month, -1)]) {
    const list = queryClient.getQueryData<Transaction[]>(transactionsQuery(one).queryKey) ?? [];
    for (const { categoryId } of list) uses.set(categoryId, (uses.get(categoryId) ?? 0) + 1);
  }
  return uses;
}

/** The usual ones first, unless the person prefers them by name. Counted once: they never change place while the form is open. */
export function useMostUsed(categories: Category[]) {
  const month = useCurrentMonth();
  const [uses] = useState(() => countUses(month));
  const byUse = usePreferences(({ categoryOrder }) => categoryOrder === 'use');
  if (!byUse) return categories;
  return [...categories].sort((a, b) => (uses.get(b.id) ?? 0) - (uses.get(a.id) ?? 0));
}

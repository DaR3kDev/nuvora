import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  createOrKeep,
  deleteRecord,
  detailQuery,
  keepLastMonth,
  monthQuery,
  refreshAll,
  request,
  saveRecord,
} from '~/shared/api';

import {
  type ImportedRow,
  MAX_IMPORTED,
  type SearchFilters,
  type Transaction,
  type TransactionInput,
  type TransactionSearch,
} from '../model/transaction';

const path = '/api/transactions';

export const transactionsQuery = (month: string) =>
  monthQuery<Transaction[]>(['transactions', 'list'], path, month);

export const useTransactions = (month: string) =>
  useQuery({ ...transactionsQuery(month), ...keepLastMonth });

export const useTransaction = (id: string | null) =>
  useQuery(detailQuery<Transaction>('transactions', path, id));

/** What was found before stays on screen while the next answer arrives. */
export function useTransactionSearch(text: string, filters: SearchFilters) {
  const query = Object.entries({ text, ...filters })
    .filter(([, value]) => value)
    .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
    .join('&');
  return useQuery({
    queryKey: ['transactions', 'search', query],
    queryFn: ({ signal }) => request<TransactionSearch>(`${path}/search?${query}`, { signal }),
    enabled: query !== '',
    placeholderData: keepPreviousData,
  });
}

/** Returns whether it is waiting for a connection. `title` names it in the meantime. */
export const createTransaction = (id: string, input: TransactionInput, title: string) =>
  createOrKeep(path, id, input, {
    title,
    date: input.date,
    amount: input.type === 'income' ? input.amount : -input.amount,
  });

export const updateTransaction = (id: string, input: TransactionInput) =>
  saveRecord(path, id, false, input);

export const deleteTransaction = (id: string) => deleteRecord(path, id);

const inParts = <T>(items: T[]) =>
  Array.from({ length: Math.ceil(items.length / MAX_IMPORTED) }, (_, part) =>
    items.slice(part * MAX_IMPORTED, (part + 1) * MAX_IMPORTED),
  );

/**
 * Adds the movements of a file. The ones already imported before are left as they are, so it can be
 * repeated after a lost connection. `onAdded` gets the ids of the new ones as they are saved.
 */
export async function importTransactions(rows: ImportedRow[], onAdded: (ids: string[]) => void) {
  try {
    for (const part of inParts(rows)) {
      const { ids } = await request<{ ids: string[] }>('/api/import', {
        method: 'POST',
        body: { rows: part },
      });
      onAdded(ids);
    }
  } finally {
    refreshAll();
  }
}

export async function undoImport(ids: string[]) {
  try {
    for (const part of inParts(ids)) {
      await request('/api/import/undo', { method: 'POST', body: { ids: part } });
    }
  } finally {
    refreshAll();
  }
}

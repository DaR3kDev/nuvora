import { useQuery } from '@tanstack/react-query';
import { deleteRecord, fromList, request, saveRecord } from '~/shared/api';

import type { Transaction, TransactionInput } from '../model/transaction';

const path = '/api/transactions';

export const useTransactions = (month: string) =>
  useQuery({
    queryKey: ['transactions', 'list', month],
    queryFn: ({ signal }) => request<Transaction[]>(`${path}?month=${month}`, { signal }),
  });

export const useTransaction = (id: string | null) =>
  useQuery({
    queryKey: ['transactions', 'detail', id],
    queryFn: ({ signal }) =>
      request<Transaction>(`${path}/${encodeURIComponent(id ?? '')}`, { signal }),
    enabled: id !== null,
    ...fromList<Transaction>(['transactions', 'list'], id),
  });

export const saveTransaction = (id: string, isNew: boolean, input: TransactionInput) =>
  saveRecord(path, id, isNew, input);

export const deleteTransaction = (id: string) => deleteRecord(path, id);

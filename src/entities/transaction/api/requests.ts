import { useQuery } from '@tanstack/react-query';
import {
  deleteRecord,
  fromList,
  keepLastMonth,
  monthQuery,
  request,
  saveRecord,
} from '~/shared/api';

import type { Transaction, TransactionInput } from '../model/transaction';

const path = '/api/transactions';

export const transactionsQuery = (month: string) =>
  monthQuery<Transaction[]>(['transactions', 'list'], path, month);

export const useTransactions = (month: string) =>
  useQuery({ ...transactionsQuery(month), ...keepLastMonth });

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

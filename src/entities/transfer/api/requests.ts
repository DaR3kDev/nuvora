import { useQuery } from '@tanstack/react-query';
import {
  deleteRecord,
  fromList,
  keepLastMonth,
  monthQuery,
  request,
  saveRecord,
} from '~/shared/api';

import type { Transfer, TransferInput } from '../model/transfer';

const path = '/api/transfers';

export const transfersQuery = (month: string) =>
  monthQuery<Transfer[]>(['transfers', 'list'], path, month);

export const useTransfers = (month: string) =>
  useQuery({ ...transfersQuery(month), ...keepLastMonth });

export const useTransfer = (id: string) =>
  useQuery({
    queryKey: ['transfers', 'detail', id],
    queryFn: ({ signal }) => request<Transfer>(`${path}/${encodeURIComponent(id)}`, { signal }),
    ...fromList<Transfer>(['transfers', 'list'], id),
  });

export const saveTransfer = (id: string, isNew: boolean, input: TransferInput) =>
  saveRecord(path, id, isNew, input);

export const deleteTransfer = (id: string) => deleteRecord(path, id);

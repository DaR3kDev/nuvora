import { useQuery } from '@tanstack/react-query';
import {
  createOrKeep,
  deleteRecord,
  detailQuery,
  keepLastMonth,
  monthQuery,
  saveRecord,
} from '~/shared/api';

import type { Transfer, TransferInput } from '../model/transfer';

const path = '/api/transfers';

export const transfersQuery = (month: string) =>
  monthQuery<Transfer[]>(['transfers', 'list'], path, month);

export const useTransfers = (month: string) =>
  useQuery({ ...transfersQuery(month), ...keepLastMonth });

export const useTransfer = (id: string) => useQuery(detailQuery<Transfer>('transfers', path, id));

/** Returns whether it is waiting for a connection. `title` names it in the meantime. */
export const createTransfer = (id: string, input: TransferInput, title: string) =>
  createOrKeep(path, id, input, { title, date: input.date, amount: input.amount });

export const updateTransfer = (id: string, input: TransferInput) =>
  saveRecord(path, id, false, input);

export const deleteTransfer = (id: string) => deleteRecord(path, id);

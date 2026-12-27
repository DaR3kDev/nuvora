import { useQuery } from '@tanstack/react-query';
import { deleteRecord, fromList, request, saveRecord } from '~/shared/api';

import type { Account, AccountInput } from '../model/account';

const path = '/api/accounts';

export const useAccounts = () =>
  useQuery({
    queryKey: ['accounts', 'list'],
    queryFn: ({ signal }) => request<Account[]>(path, { signal }),
  });

export const useAccount = (id: string | null) =>
  useQuery({
    queryKey: ['accounts', 'detail', id],
    queryFn: ({ signal }) =>
      request<Account>(`${path}/${encodeURIComponent(id ?? '')}`, { signal }),
    enabled: id !== null,
    ...fromList<Account>(['accounts', 'list'], id),
  });

export const saveAccount = (id: string, isNew: boolean, input: AccountInput) =>
  saveRecord(path, id, isNew, input);

export const deleteAccount = (id: string) => deleteRecord(path, id);

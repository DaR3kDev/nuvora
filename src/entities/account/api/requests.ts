import { useQuery } from '@tanstack/react-query';
import {
  deleteRecord,
  detailQuery,
  listQuery,
  recordPath,
  refreshAll,
  request,
  saveRecord,
} from '~/shared/api';

import type { Account, AccountInput } from '../model/account';
import type { CardStatus } from '../model/card';

const path = '/api/accounts';

export const useAccounts = () => useQuery(listQuery<Account>('accounts', path));

export const useAccount = (id: string | null) =>
  useQuery(detailQuery<Account>('accounts', path, id));

/** `null` without the days of cutoff and payment. */
export const useCardStatus = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: ['accounts', 'card', id],
    queryFn: ({ signal }) =>
      request<{ status: CardStatus | null }>(`${recordPath(path, id)}/card`, { signal }),
    enabled,
  });

export async function setArchived(id: string, archived: boolean) {
  await request(`${recordPath(path, id)}/status`, { method: 'PUT', body: { archived } });
  refreshAll();
}

export const saveAccount = (id: string, isNew: boolean, input: AccountInput) =>
  saveRecord(path, id, isNew, input);

export const deleteAccount = (id: string) => deleteRecord(path, id);

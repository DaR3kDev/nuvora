import { useQuery } from '@tanstack/react-query';
import { deleteRecord, fromList, queryClient, refreshAll, request, saveRecord } from '~/shared/api';

import type { PocketMovement, PocketMovementInput } from '../model/movement';
import type { Pocket, PocketInput, PocketStatus } from '../model/pocket';

const path = '/api/pockets';

export const usePockets = (enabled = true) =>
  useQuery({
    queryKey: ['pockets', 'list'],
    queryFn: ({ signal }) => request<Pocket[]>(path, { signal }),
    enabled,
  });

export const usePocket = (id: string | null) =>
  useQuery({
    queryKey: ['pockets', 'detail', id],
    queryFn: ({ signal }) => request<Pocket>(`${path}/${encodeURIComponent(id ?? '')}`, { signal }),
    enabled: id !== null,
    ...fromList<Pocket>(['pockets', 'list'], id),
  });

export const savePocket = (id: string, isNew: boolean, input: PocketInput) =>
  saveRecord(path, id, isNew, input);

export const deletePocket = (id: string) => deleteRecord(path, id);

export const setPocketStatus = async (id: string, status: PocketStatus) => {
  await request(`${path}/${encodeURIComponent(id)}/status`, { method: 'PUT', body: { status } });
  await refreshAll();
};

export const usePocketMovements = (id: string) =>
  useQuery({
    queryKey: ['pockets', 'movements', id],
    queryFn: ({ signal }) =>
      request<PocketMovement[]>(`${path}/${encodeURIComponent(id)}/movements`, { signal }),
  });

/** `id` identifies the operation: sending it again does not move the money twice. */
export const movePocketMoney = async (id: string, input: PocketMovementInput) => {
  await request('/api/pocket-movements', { method: 'POST', body: { ...input, id } });
  refreshAll();
};

const scheduleKey = 'pocket-schedule';

/**
 * Asks the server to make the monthly contributions that are due, when the app opens and when it
 * comes back after an hour. The server decides which ones are missing.
 */
export const useScheduledContributions = () =>
  useQuery({
    queryKey: [scheduleKey],
    queryFn: async () => {
      const result = await request<{ made: number }>('/api/pocket-schedule', {
        method: 'POST',
        body: {},
      });
      if (result.made > 0) {
        // Not awaited, and without itself: this query is still running.
        queryClient.invalidateQueries({ predicate: ({ queryKey }) => queryKey[0] !== scheduleKey });
      }
      return result;
    },
    staleTime: 60 * 60 * 1000,
  });

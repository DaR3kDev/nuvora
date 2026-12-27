import { useQuery } from '@tanstack/react-query';
import { deleteRecord, fromList, request, saveRecord } from '~/shared/api';

import type { Recurring, RecurringInput } from '../model/recurring';

const path = '/api/recurring';

export const useRecurringList = (enabled = true) =>
  useQuery({
    queryKey: ['recurring', 'list'],
    queryFn: ({ signal }) => request<Recurring[]>(path, { signal }),
    enabled,
  });

export const useRecurring = (id: string | null) =>
  useQuery({
    queryKey: ['recurring', 'detail', id],
    queryFn: ({ signal }) =>
      request<Recurring>(`${path}/${encodeURIComponent(id ?? '')}`, { signal }),
    enabled: id !== null,
    ...fromList<Recurring>(['recurring', 'list'], id),
  });

export const saveRecurring = (id: string, isNew: boolean, input: RecurringInput) =>
  saveRecord(path, id, isNew, input);

export const deleteRecurring = (id: string) => deleteRecord(path, id);

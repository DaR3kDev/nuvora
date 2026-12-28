import { useQuery } from '@tanstack/react-query';
import { deleteRecord, detailQuery, listQuery, saveRecord } from '~/shared/api';

import type { Recurring, RecurringInput } from '../model/recurring';

const path = '/api/recurring';

export const useRecurringList = (enabled = true) =>
  useQuery({ ...listQuery<Recurring>('recurring', path), enabled });

export const useRecurring = (id: string | null) =>
  useQuery(detailQuery<Recurring>('recurring', path, id));

export const saveRecurring = (id: string, isNew: boolean, input: RecurringInput) =>
  saveRecord(path, id, isNew, input);

export const deleteRecurring = (id: string) => deleteRecord(path, id);

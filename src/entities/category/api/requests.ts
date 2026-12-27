import { useQuery } from '@tanstack/react-query';
import { deleteRecord, request, saveRecord } from '~/shared/api';

import type { Category, CategoryInput } from '../model/category';

const path = '/api/categories';

export const useCategories = () =>
  useQuery({
    queryKey: ['categories', 'list'],
    queryFn: ({ signal }) => request<Category[]>(path, { signal }),
  });

export const useCategory = (id: string | null) =>
  useQuery({
    queryKey: ['categories', 'detail', id],
    queryFn: ({ signal }) =>
      request<Category>(`${path}/${encodeURIComponent(id ?? '')}`, { signal }),
    enabled: id !== null,
  });

export const saveCategory = (id: string, isNew: boolean, input: CategoryInput) =>
  saveRecord(path, id, isNew, input);

export const deleteCategory = (id: string) => deleteRecord(path, id);

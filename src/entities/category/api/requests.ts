import { useQuery } from '@tanstack/react-query';
import { deleteRecord, detailQuery, listQuery, saveRecord } from '~/shared/api';

import type { Category, CategoryInput } from '../model/category';

const path = '/api/categories';

export const useCategories = () => useQuery(listQuery<Category>('categories', path));

export const useCategory = (id: string | null) =>
  useQuery(detailQuery<Category>('categories', path, id));

export const saveCategory = (id: string, isNew: boolean, input: CategoryInput) =>
  saveRecord(path, id, isNew, input);

export const deleteCategory = (id: string) => deleteRecord(path, id);

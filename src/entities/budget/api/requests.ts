import { useQuery } from '@tanstack/react-query';
import { deleteRecord, keepLastMonth, monthQuery, saveRecord } from '~/shared/api';

import type { Budget, BudgetInput } from '../model/budget';

const path = '/api/budgets';

/** `null` while the month is not known yet. */
export const budgetsQuery = (month: string | null) =>
  monthQuery<Budget[]>(['budgets'], path, month);

export const useBudgets = (month: string | null) => useQuery(budgetsQuery(month));

/** For a month that is chosen on screen. */
export const useChosenBudgets = (month: string, enabled = true) =>
  useQuery({ ...budgetsQuery(month), ...keepLastMonth, enabled });

/** A category has one at most, so saving it twice changes nothing. */
export const saveBudget = (categoryId: string, input: BudgetInput) =>
  saveRecord(path, categoryId, false, input);

export const deleteBudget = (categoryId: string) => deleteRecord(path, categoryId);

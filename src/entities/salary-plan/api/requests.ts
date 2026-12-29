import { useQuery } from '@tanstack/react-query';
import { keepLastMonth, monthQuery, refreshAll, request } from '~/shared/api';

import type { SalaryMonth, SalaryPlan } from '../model/salary-plan';

const path = '/api/salary-plan';

/** `null` while the month is not known yet. */
export const salaryMonthQuery = (month: string | null) =>
  monthQuery<SalaryMonth>(['salary-plan'], path, month);

export const useSalaryMonth = (month: string | null) => useQuery(salaryMonthQuery(month));

/** For a month that is chosen on screen. */
export const useChosenSalaryMonth = (month: string, enabled = true) =>
  useQuery({ ...salaryMonthQuery(month), ...keepLastMonth, enabled });

export async function saveSalaryPlan(plan: SalaryPlan) {
  await request(path, { method: 'PUT', body: plan });
  refreshAll();
}

export async function deleteSalaryPlan() {
  await request(path, { method: 'DELETE' });
  refreshAll();
}

import { useQuery } from '@tanstack/react-query';
import { refreshAll, request } from '~/shared/api';

import type { SalaryMonth, SalaryPlan } from '../model/salary-plan';

const path = '/api/salary-plan';

/** `null` while the month is not known yet. */
export const useSalaryMonth = (month: string | null) =>
  useQuery({
    queryKey: ['salary-plan', month],
    queryFn: ({ signal }) => request<SalaryMonth>(`${path}?month=${month}`, { signal }),
    enabled: month !== null,
  });

export async function saveSalaryPlan(plan: SalaryPlan) {
  await request(path, { method: 'PUT', body: plan });
  await refreshAll();
}

export async function deleteSalaryPlan() {
  await request(path, { method: 'DELETE' });
  await refreshAll();
}

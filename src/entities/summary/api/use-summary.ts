import { useQuery } from '@tanstack/react-query';
import { keepLastMonth, monthQuery } from '~/shared/api';

import type { Summary } from '../model/summary';

export const summaryQuery = (month: string) =>
  monthQuery<Summary>(['summary'], '/api/summary', month);

export const useSummary = (month: string, enabled = true) =>
  useQuery({ ...summaryQuery(month), enabled });

/** For a month that is chosen on screen. */
export const useChosenSummary = (month: string) =>
  useQuery({ ...summaryQuery(month), ...keepLastMonth });

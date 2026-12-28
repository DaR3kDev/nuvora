import { useQuery } from '@tanstack/react-query';
import { deleteRecord, listQuery, recordPath, saveRecord } from '~/shared/api';

import type { Debt, DebtInput, DebtPaymentInput } from '../model/debt';

const path = '/api/debts';
const paymentsPath = (debtId: string) => `${recordPath(path, debtId)}/payments`;

/** All of them with their payments: a person has a few. */
export const useDebts = (enabled = true) =>
  useQuery({ ...listQuery<Debt>('debts', path), enabled });

export const saveDebt = (id: string, isNew: boolean, input: DebtInput) =>
  saveRecord(path, id, isNew, input);
export const deleteDebt = (id: string) => deleteRecord(path, id);

export const saveDebtPayment = (
  debtId: string,
  id: string,
  isNew: boolean,
  input: DebtPaymentInput,
) => saveRecord(paymentsPath(debtId), id, isNew, input);
export const deleteDebtPayment = (debtId: string, id: string) =>
  deleteRecord(paymentsPath(debtId), id);

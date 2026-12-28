import type { Account } from '~/entities/account';
import type { Pocket, PocketInput } from '~/entities/pocket';
import { formatPercent, parsePercent } from '~/shared/lib';

/** A pocket while it is being written: what can be left empty is still text or zero. */
export type Values = {
  name: string;
  description: string;
  accountId: string;
  goalAmount: number;
  deadline: string;
  autoAmount: number;
  autoDay: string;
  incomePercent: string;
};

/** Fields left empty mean "without one". Text that is not a number is left for the schema. */
export const toInput = (values: Values): PocketInput => ({
  ...values,
  goalAmount: values.goalAmount || null,
  deadline: values.deadline.trim() || null,
  autoAmount: values.autoAmount || null,
  autoDay: values.autoDay.trim() ? Number(values.autoDay) : null,
  incomePercent: parsePercent(values.incomePercent),
});

export const fromPocket = (pocket: Pocket | undefined, accounts: Account[]): Values => ({
  name: pocket?.name ?? '',
  description: pocket?.description ?? '',
  accountId: pocket?.accountId ?? (accounts.length === 1 ? accounts[0].id : ''),
  goalAmount: pocket?.goalAmount ?? 0,
  deadline: pocket?.deadline ?? '',
  autoAmount: pocket?.autoAmount ?? 0,
  autoDay: pocket?.autoDay ? String(pocket.autoDay) : '',
  incomePercent: pocket?.incomePercent ? formatPercent(pocket.incomePercent) : '',
});

/** Whether it has something in the part of the form that starts closed. */
export const usesMore = ({ deadline, description, autoAmount, incomePercent }: Pocket) =>
  Boolean(deadline || description || autoAmount || incomePercent > 0);

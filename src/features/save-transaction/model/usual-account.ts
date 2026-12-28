import type { Account } from '~/entities/account';
import { usePreferences } from '~/shared/preferences';

/** The only one, the one chosen for it, or the one of the last movement: most people pay from the same place. */
export function usualAccount(accounts: Account[]) {
  if (accounts.length === 1) return accounts[0].id;
  const { usualAccountId, lastAccountId } = usePreferences.getState();
  return [usualAccountId, lastAccountId].find((one) => accounts.some(({ id }) => id === one)) ?? '';
}

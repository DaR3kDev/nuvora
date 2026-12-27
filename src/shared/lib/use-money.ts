import { usePreferences } from '../preferences';
import { formatMoney } from './money';

const mask = () => '$\u00A0•••••';

/**
 * Writes amounts for a screen that others may see: hidden when the user asks for it. Forms use
 * `formatMoney`, because there the amount is what is being decided.
 */
export function useMoney(): (amount: number) => string {
  return usePreferences(({ hideAmounts }) => hideAmounts) ? mask : formatMoney;
}

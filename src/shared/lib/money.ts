/** Largest amount a single field accepts, in whole pesos. */
export const MAX_AMOUNT = 999_999_999_999;

/**
 * 1200000 → "$ 1.200.000". Written by hand so server, Hermes and browsers all agree.
 * The space does not break, so the sign never ends a line without its number.
 */
export function formatMoney(amount: number) {
  return `${amount < 0 ? '-' : ''}$\u00A0${groupDigits(String(Math.abs(amount)))}`;
}

export function groupDigits(digits: string) {
  return digits.replace(/\B(?=(\d{3})+$)/g, '.');
}

/** Whole pesos in what was typed or pasted. The cents of "35.000,00" are left out. */
export const readMoney = (text: string) =>
  Number(text.replace(/,\d{1,2}\s*$/, '').replace(/\D/g, ''));

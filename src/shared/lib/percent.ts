import * as z from 'zod';

// Percentages have up to two decimals. Sums and shares are made with whole hundredths of a percent,
// so a decimal like 33.33 never leaves a rounding error in the pesos.

const toHundredths = (percent: number) => Math.round(percent * 100);

/** From `min` to 100. */
export function percentSchema(min: number) {
  const message = `Escribe un porcentaje entre ${min} y 100, con máximo dos decimales.`;
  return z
    .number(message)
    .min(min, message)
    .max(100, message)
    .refine((percent) => Math.abs(percent * 100 - toHundredths(percent)) < 1e-6, message);
}

/** Reads "12,5" and "12.5" alike. Empty is 0, and what is not a percentage is NaN. */
export function parsePercent(text: string) {
  const clean = text.trim();
  if (clean === '') return 0;
  return /^\d{1,3}([.,]\d{0,2})?$/.test(clean) ? Number(clean.replace(',', '.')) : Number.NaN;
}

/** 12.5 → "12,5", the way decimals are written in Colombia. */
export const formatPercent = (percent: number) =>
  String(toHundredths(percent) / 100).replace('.', ',');

export const sumPercents = (percents: number[]) =>
  percents.reduce((sum, percent) => sum + toHundredths(percent), 0) / 100;

/** Whole pesos, rounded down. */
export function shareOf(amount: number, percent: number) {
  // Splitting the amount first keeps every product an exact integer.
  const hundredths = toHundredths(percent);
  return (
    Math.floor(amount / 10_000) * hundredths + Math.floor(((amount % 10_000) * hundredths) / 10_000)
  );
}

/** One month of someone made up. The same numbers in every explanation, so they add up. */
const start = 1_000_000;
const groceries = 120_000;
const setAside = 300_000;

export const story = {
  name: 'Rosa',
  start,
  groceries,
  left: start - groceries,
  setAside,
  goal: 500_000,
  free: start - groceries - setAside,
  /** The most she wants to spend on groceries in the month. */
  limit: 200_000,
};

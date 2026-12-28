/** "1 fila" or "3 filas". */
export const countOf = (total: number, one: string, many: string) =>
  `${total} ${total === 1 ? one : many}`;

/** The same list with `item` if it was missing, or without it. */
export const toggled = <T>(list: readonly T[], item: T) =>
  list.includes(item) ? list.filter((other) => other !== item) : [...list, item];

/** To sort from the newest. The ones of the same day keep their order. */
export function newestFirst(a: { date: string }, b: { date: string }) {
  // Not `localeCompare`, which is slow on phones.
  if (a.date === b.date) return 0;
  return a.date < b.date ? 1 : -1;
}

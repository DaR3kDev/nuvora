/** Current day in Colombia (UTC-5 all year) as YYYY-MM-DD, wherever the server runs. */
export function bogotaToday() {
  return new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

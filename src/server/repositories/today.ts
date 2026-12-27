const HOUR = 60 * 60 * 1000;

/** Day in Colombia (UTC-5 all year), `offset` days from today, wherever the server runs. */
export function bogotaToday(offset = 0) {
  return new Date(Date.now() + (offset * 24 - 5) * HOUR).toISOString().slice(0, 10);
}

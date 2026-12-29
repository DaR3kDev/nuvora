const HOUR = 3_600_000;
/** Nobody wants to hear about it while sleeping. */
const [FROM, UNTIL] = [8, 21];
/** Less than a day, so that it does not move later and later. */
const EVERY = 20 * HOUR;

/** The last version that was announced, and when. */
export type Announced = { version: string; at: number };

/** Once a day until it is installed, and right away if there is an even newer one. */
export function shouldAnnounce(version: string, last: Announced | null, now: Date) {
  const hour = now.getHours();
  if (hour < FROM || hour >= UNTIL) return false;
  return last?.version !== version || now.getTime() - last.at >= EVERY;
}

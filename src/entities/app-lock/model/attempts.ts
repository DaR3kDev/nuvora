import * as z from 'zod';

export const attemptsSchema = z.object({
  failures: z.int().min(0),
  /** Milliseconds since 1970. */
  blockedUntil: z.number(),
});
export type Attempts = z.infer<typeof attemptsSchema>;

const FREE_FAILURES = 5;
const FIRST_WAIT = 30_000;
const LONGEST_WAIT = 60 * 60_000;
/** The waits depend on the clock of the phone, which whoever holds it can change. This does not. */
const MAX_FAILURES = 10;

export const noAttempts: Attempts = { failures: 0, blockedUntil: 0 };

/** No other PIN is accepted: the way in is the fingerprint, the face or signing in again. */
export const isExhausted = ({ failures }: Attempts) => failures >= MAX_FAILURES;

/** From the fifth wrong PIN on, each one doubles the wait: 30 s, 1 min… up to an hour. */
export function addFailure({ failures }: Attempts, now: number): Attempts {
  const total = failures + 1;
  if (total < FREE_FAILURES) return { failures: total, blockedUntil: 0 };
  const wait = Math.min(FIRST_WAIT * 2 ** (total - FREE_FAILURES), LONGEST_WAIT);
  return { failures: total, blockedUntil: now + wait };
}

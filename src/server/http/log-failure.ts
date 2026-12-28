import { DrizzleQueryError } from 'drizzle-orm/errors';

/** Leaves a failure of the server in its log. */
export function logFailure(error: unknown) {
  if (!(error instanceof DrizzleQueryError)) return console.error(error);
  // The message of a failed query has its values: amounts and notes do not belong in a log.
  console.error(error.query, error.cause ?? new Error('Query'));
}

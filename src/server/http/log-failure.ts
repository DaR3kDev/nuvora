import { DrizzleQueryError } from 'drizzle-orm/errors';

import { sendReport } from '~/shared/error-reports';

/** Leaves a failure of the server in its log and in Sentry. */
export async function logFailure(error: unknown) {
  // The message of a failed query has its values: amounts and notes do not belong in a log.
  const safe = error instanceof DrizzleQueryError ? (error.cause ?? new Error('Query')) : error;
  if (error instanceof DrizzleQueryError) console.error(error.query, safe);
  else console.error(safe);
  await sendReport(safe, 'server');
}

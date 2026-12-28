import { sendReport } from './send-report';

/** An error that repeats itself says the same every time. */
const MAX_REPORTS = 5;

/** Reports the errors that nothing handled, in browsers. */
export function startReports() {
  let sent = 0;
  const report = (reason: unknown) => {
    sent += 1;
    if (sent <= MAX_REPORTS) sendReport(reason, 'web');
  };
  globalThis.addEventListener?.('error', (event) => report(event.error ?? event.message));
  globalThis.addEventListener?.('unhandledrejection', (event) => report(event.reason));
}

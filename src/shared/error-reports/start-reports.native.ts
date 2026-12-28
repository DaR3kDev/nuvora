import * as Sentry from '@sentry/react-native';

import { dsn } from './send-report';

/** Reports the errors that nothing handled and the times the app closes by itself. */
export function startReports() {
  if (!dsn || __DEV__) return;
  Sentry.init({
    dsn,
    // Only the error and the model of the phone: who uses it and what they did stay here.
    sendDefaultPii: false,
    maxBreadcrumbs: 0,
    enableAutoSessionTracking: false,
    beforeSend: ({ user: _user, request: _request, breadcrumbs: _breadcrumbs, ...event }) => event,
  });
}

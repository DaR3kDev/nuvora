import app from '../../../app.json';

const { version, extra } = app.expo;

/** From Sentry's project settings. It only allows sending, so it may be public. Empty: no reports. */
export const dsn: string = extra.sentryDsn;

const FRAME = /^\s*at (?:(.*?) \()?(.*?):(\d+):(\d+)\)?$/;

/** Sentry reads the calls from the first to the last one, the other way around from `stack`. */
function framesOf(stack = '') {
  const frames = stack.split('\n').flatMap((line) => {
    const match = FRAME.exec(line);
    if (!match) return [];
    const [, name, file, row, column] = match;
    // What follows "?" in an address may be private, such as the link to change a password.
    const filename = file.split('?')[0];
    return [{ function: name, filename, lineno: Number(row), colno: Number(column) }];
  });
  return frames.reverse();
}

/**
 * Tells Sentry about a failure, from the server and from browsers. Phones use its library, which
 * also sees the app closing by itself. Only the error goes: no user, address or data.
 */
export async function sendReport(reason: unknown, where: 'server' | 'web') {
  if (!dsn || process.env.NODE_ENV !== 'production') return;
  const error = reason instanceof Error ? reason : new Error(String(reason));
  const { protocol, host, username, pathname } = new URL(dsn);
  const id = crypto.randomUUID().replaceAll('-', '');
  const event = {
    event_id: id,
    timestamp: Date.now() / 1000,
    platform: 'javascript',
    level: 'error',
    release: `nuvora@${version}`,
    environment: 'production',
    tags: { where },
    exception: {
      values: [
        { type: error.name, value: error.message, stacktrace: { frames: framesOf(error.stack) } },
      ],
    },
  };
  try {
    await fetch(`${protocol}//${host}/api${pathname}/envelope/?sentry_key=${username}`, {
      method: 'POST',
      body: [{ event_id: id }, { type: 'event' }, event].map((x) => JSON.stringify(x)).join('\n'),
      // The person waits for the answer of the server meanwhile.
      signal: AbortSignal.timeout(2000),
    });
  } catch {
    // Failing to report must not be another failure.
  }
}

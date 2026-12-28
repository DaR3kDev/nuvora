import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { expo } from '@better-auth/expo';
import { betterAuth } from 'better-auth';
import { isAPIError } from 'better-auth/api';

import { getDb } from '../db/client';
import { credentials, rateLimits, sessions, users, verifications } from '../db/schema';
import { logFailure } from '../http/log-failure';
import { deleteUserData } from './delete-user-data';
import { setUpUser } from './set-up-user';

const development = process.env.NODE_ENV !== 'production';

// Hosts a phone or browser uses to reach the dev server on the local network.
const localHosts = ['localhost:*', '127.0.0.1:*', '192.168.*.*:*', '10.*.*.*:*', '172.*.*.*:*'];

/** Guessing a password takes many attempts; whoever forgot theirs needs a few. */
const passwordAttempts = { window: 5 * 60, max: 10 };

function createAuth() {
  const baseURL = process.env.BETTER_AUTH_URL;
  if (!baseURL && !development) throw new Error('BETTER_AUTH_URL is not set');
  if (!process.env.BETTER_AUTH_SECRET) throw new Error('BETTER_AUTH_SECRET is not set');

  return betterAuth({
    baseURL: baseURL || { allowedHosts: localHosts, protocol: 'http' },
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: development ? ['nuvora://', 'exp://', 'exp://**'] : ['nuvora://'],
    database: drizzleAdapter(getDb(), {
      provider: 'sqlite',
      schema: {
        user: users,
        session: sessions,
        account: credentials,
        verification: verifications,
        rateLimit: rateLimits,
      },
    }),
    // Expo Hosting writes this header itself. Password attempts are limited by address.
    advanced: { ipAddress: { ipAddressHeaders: ['x-real-ip'] } },
    rateLimit: {
      // Better Auth would look for NODE_ENV while it runs, and Expo Hosting does not set it.
      enabled: !development,
      storage: 'database',
      customRules: {
        '/sign-in/email': passwordAttempts,
        '/change-password': passwordAttempts,
        '/delete-user': passwordAttempts,
        '/sign-up/email': { window: 60 * 60, max: 10 },
        // Asked for all the time and with nothing to guess: it would only write to the database.
        '/get-session': false,
      },
    },
    // For five minutes the signed cookie is enough to read: see `route.ts`.
    session: { cookieCache: { enabled: true, maxAge: 5 * 60 } },
    emailAndPassword: { enabled: true, minPasswordLength: 8 },
    onAPIError: {
      // The others are answers for the user, such as a wrong password.
      onError: async (error) => {
        if (!isAPIError(error) || error.statusCode >= 500) await logFailure(error);
      },
    },
    user: {
      deleteUser: { enabled: true, beforeDelete: (user) => deleteUserData(user.id) },
    },
    plugins: [expo()],
    databaseHooks: { user: { create: { after: (user) => setUpUser(user.id) } } },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  auth ??= createAuth();
  return auth;
}

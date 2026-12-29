import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { expo } from '@better-auth/expo';
import { betterAuth } from 'better-auth';
import { APIError, createAuthMiddleware, isAPIError } from 'better-auth/api';
import { username } from 'better-auth/plugins/username';
import { isCommonPassword } from '~/entities/session/model/common-password';
import { storedUserSchema } from '~/entities/session/model/credentials';
import {
  foldUsername,
  isUsername,
  MAX_USERNAME,
  MIN_USERNAME,
} from '~/entities/session/model/username';
import { monthStartSchema } from '~/shared/lib/date';

import { getDb } from '../db/client';
import { credentials, rateLimits, sessions, users, verifications } from '../db/schema';
import { logFailure } from '../http/log-failure';
import { deleteUserData } from './delete-user-data';
import { recoveryCode } from './recovery-code';
import { setUpUser } from './set-up-user';
import { countAttempt, forgetAttempts } from './user-attempts';

const development = process.env.NODE_ENV !== 'production';

// Hosts a phone or browser uses to reach the dev server on the local network.
const localHosts = ['localhost:*', '127.0.0.1:*', '192.168.*.*:*', '10.*.*.*:*', '172.*.*.*:*'];

/** Guessing a password takes many attempts; whoever forgot theirs needs a few. */
const passwordAttempts = { window: 5 * 60, max: 10 };

/** The app checks them in its forms. This is for who writes to the server without the app. */
async function checkUser(user: { name?: string; image?: string | null }) {
  if (!storedUserSchema.safeParse(user).success) {
    throw new APIError('BAD_REQUEST', { code: 'INVALID_USER', message: 'Invalid name or image' });
  }
}

/** Only the new ones: whoever already has a common password can still sign in. */
function checkNewPassword({ path, body }: { path: string; body?: Record<string, unknown> }) {
  const password = { '/sign-up/email': body?.password, '/change-password': body?.newPassword }[
    path
  ];
  if (typeof password === 'string' && isCommonPassword(password)) {
    throw new APIError('BAD_REQUEST', { code: 'COMMON_PASSWORD', message: 'Common password' });
  }
}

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
        '/sign-in/username': passwordAttempts,
        '/sign-in/recovery': passwordAttempts,
        '/recovery-code': passwordAttempts,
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
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        checkNewPassword(ctx);
        // Like the ones of each address, only for the real server.
        if (!development) await countAttempt(ctx);
      }),
      after: createAuthMiddleware(async (ctx) => {
        if (!development && ctx.context.newSession) await forgetAttempts(ctx);
      }),
    },
    onAPIError: {
      // The others are answers for the user, such as a wrong password.
      onError: async (error) => {
        if (!isAPIError(error) || error.statusCode >= 500) logFailure(error);
      },
    },
    user: {
      additionalFields: {
        monthStart: {
          type: 'number',
          required: false,
          defaultValue: 1,
          validator: { input: monthStartSchema },
        },
      },
      deleteUser: { enabled: true, beforeDelete: (user) => deleteUserData(user.id) },
    },
    // The app does not use them. One would tell anyone who has an account, and the other gives the
    // keys of all the sessions to whoever has one: see `devices.ts`.
    disabledPaths: ['/is-username-available', '/list-sessions'],
    plugins: [
      expo(),
      recoveryCode(),
      username({
        displayUsername: false,
        minUsernameLength: MIN_USERNAME,
        maxUsernameLength: MAX_USERNAME,
        usernameValidator: isUsername,
        usernameNormalization: foldUsername,
      }),
    ],
    databaseHooks: {
      user: {
        create: { before: checkUser, after: (user) => setUpUser(user.id) },
        update: { before: checkUser },
      },
    },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  auth ??= createAuth();
  return auth;
}

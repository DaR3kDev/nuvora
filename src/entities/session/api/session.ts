import { randomUUID } from 'expo-crypto';
import { authClient, endSession, outbox, queryClient } from '~/shared/api';

import { toImage } from '../model/avatar';
import {
  COMMON_PASSWORD,
  type OwnPasswordInput,
  type PasswordInput,
  type ProfileInput,
  type RecoverInput,
  type SignInInput,
  type SignUpInput,
} from '../model/credentials';
import { forgetCode, showCode, waitForCode } from '../model/recovery-store';

const messages: Record<string, string> = {
  INVALID_PASSWORD: 'La contraseña no es correcta.',
  INVALID_EMAIL_OR_PASSWORD: 'El correo o la contraseña no coinciden.',
  INVALID_USERNAME_OR_PASSWORD: 'El usuario o la contraseña no coinciden.',
  // It could never be a username: a name with spaces, for example.
  INVALID_USERNAME: 'El usuario o la contraseña no coinciden.',
  USERNAME_TOO_SHORT: 'El usuario o la contraseña no coinciden.',
  USERNAME_TOO_LONG: 'El usuario o la contraseña no coinciden.',
  INVALID_RECOVERY_CODE: 'El usuario o el código no coinciden.',
  COMMON_PASSWORD,
  TOO_MANY_ATTEMPTS:
    'Hubo demasiados intentos con este usuario. Espera una hora o entra con tu código de recuperación.',
  USERNAME_IS_ALREADY_TAKEN: 'Ese usuario ya está en uso. Prueba con otro.',
};

type Result<Data> = { data: Data; error: { code?: string; status: number } | null };

/** Waits for an answer of Better Auth and rejects with a message that can be shown to the user. */
async function check<Data>(answer: Promise<Result<Data>>) {
  const { data, error } = await answer.catch(() => {
    throw new Error('No hay conexión con el servidor. Revisa tu red e inténtalo de nuevo.');
  });
  if (!error) return data as NonNullable<Data>;
  const { code = '', status } = error;
  if (messages[code]) throw new Error(messages[code]);
  if (status === 429) throw new Error('Demasiados intentos. Espera un momento.');
  if (status === 401) {
    // Closed from another device, or its user no longer exists.
    await endSession();
    queryClient.clear();
    throw new Error('Tu sesión ya había terminado. Entra de nuevo y vuelve a intentarlo.');
  }
  if (status >= 500) throw new Error('El servidor falló. Espera un momento y vuelve a intentarlo.');
  // With the code, whoever reports it says what happened.
  throw new Error(`No se pudo completar. Inténtalo de nuevo. (${status} ${code})`);
}

/**
 * The signed-in user, or `null`. Phones keep a copy of the session, so the app opens with it while
 * the server confirms it.
 */
export function useSession() {
  const { data, isPending } = authClient.useSession();
  return { user: data?.user ?? null, isPending: isPending && !data };
}

// Signing in also starts clean: a session that expired by itself leaves its data behind.
export async function signIn({ user, password }: SignInInput) {
  queryClient.clear();
  await check(
    user.includes('@')
      ? authClient.signIn.email({ email: user, password })
      : authClient.signIn.username({ username: user, password }),
  );
}

export async function signUp({ username, password }: SignUpInput) {
  queryClient.clear();
  // Before there is a session, or the app would open for a moment.
  waitForCode();
  try {
    await check(
      authClient.signUp.email({
        name: username,
        username,
        password,
        // Better Auth needs one. ".invalid" never exists, so nobody can receive anything there.
        email: `${randomUUID()}@nuvora.invalid`,
      }),
    );
  } catch (reason) {
    forgetCode();
    throw reason;
  }
}

/** Replaces the previous code, which stops working. */
export async function createRecoveryCode({ password }: OwnPasswordInput) {
  const { code } = await check(
    authClient.$fetch<{ code: string }>('/recovery-code', { method: 'POST', body: { password } }),
  );
  return code;
}

/** The first code of who has just registered. Without it the app opens anyway. */
export async function prepareCode(input: OwnPasswordInput) {
  try {
    showCode(await createRecoveryCode(input));
  } catch {
    forgetCode();
    throw new Error(
      'Tu cuenta está lista, pero falta tu código de recuperación. Créalo en Perfil.',
    );
  }
}

/** Changes a forgotten password. The code is used up, and another one takes its place. */
export async function recoverAccess(input: RecoverInput) {
  queryClient.clear();
  const { code } = await check(
    authClient.$fetch<{ code: string }>('/sign-in/recovery', { method: 'POST', body: input }),
  );
  showCode(code);
  // Better Auth only looks for the new session by itself after its own requests.
  authClient.$store.notify('$sessionSignal');
}

export async function updateProfile({ name, username, symbol }: ProfileInput) {
  await check(
    authClient.updateUser({ name, image: toImage(symbol), ...(username && { username }) }),
  );
}

/** In the account and not on the device: the totals have to be the same on all of them. */
export async function saveMonthStart({ monthStart }: { monthStart: number }) {
  await check(authClient.updateUser({ monthStart }));
}

/** Whoever was signed in somewhere else with the old one has to sign in again. */
export async function changePassword({ current, next }: PasswordInput) {
  await check(
    authClient.changePassword({
      currentPassword: current,
      newPassword: next,
      revokeOtherSessions: true,
    }),
  );
}

/** Deletes the user and everything they recorded. There is no way back. */
export async function deleteUser({ password }: OwnPasswordInput) {
  // Asked before: the screens change user as soon as this one is gone.
  const { userId } = outbox.store.getState();
  await check(authClient.deleteUser({ password }));
  if (userId) outbox.forget(userId);
  queryClient.clear();
}

export async function signOut() {
  await check(authClient.signOut());
  // The next person to use this device must not see this user's data.
  queryClient.clear();
}

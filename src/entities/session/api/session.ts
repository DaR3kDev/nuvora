import { authClient, queryClient } from '~/shared/api';

import { toImage } from '../model/avatar';
import type {
  DeleteUserInput,
  PasswordInput,
  ProfileInput,
  SignInInput,
  SignUpInput,
} from '../model/credentials';

const messages: Record<string, string> = {
  INVALID_PASSWORD: 'La contraseña no es correcta.',
  INVALID_EMAIL_OR_PASSWORD: 'El correo o la contraseña no coinciden.',
  USER_ALREADY_EXISTS: 'Ya hay una cuenta con ese correo. Entra con tu contraseña.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    'Ya hay una cuenta con ese correo. Entra con tu contraseña.',
};

type Result = { error: { code?: string; status: number } | null };

/** Waits for an answer of Better Auth and rejects with a message that can be shown to the user. */
async function check(answer: Promise<Result>) {
  const { error } = await answer.catch(() => {
    throw new Error('No hay conexión con el servidor. Revisa tu red e inténtalo de nuevo.');
  });
  if (!error) return;
  const { code = '', status } = error;
  if (messages[code]) throw new Error(messages[code]);
  if (status === 429) throw new Error('Demasiados intentos. Espera un momento.');
  if (status === 401) {
    // Closed from another device, or its user no longer exists. The signed cookie would keep the app
    // open for some minutes more, with every change to the user failing: it goes to sign in instead.
    await authClient.signOut().catch(() => {});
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
export async function signIn(input: SignInInput) {
  queryClient.clear();
  await check(authClient.signIn.email(input));
}

export async function signUp(input: SignUpInput) {
  queryClient.clear();
  await check(authClient.signUp.email(input));
}

export async function updateProfile({ name, symbol }: ProfileInput) {
  await check(authClient.updateUser({ name, image: toImage(symbol) }));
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
export async function deleteUser({ password }: DeleteUserInput) {
  await check(authClient.deleteUser({ password }));
  queryClient.clear();
}

export async function signOut() {
  await check(authClient.signOut());
  // The next person to use this device must not see this user's data.
  queryClient.clear();
}

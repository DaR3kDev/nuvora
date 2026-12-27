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

function check({ error }: Result) {
  if (!error) return;
  if (error.status === 429) throw new Error('Demasiados intentos. Espera un momento.');
  throw new Error(
    messages[error.code ?? ''] ?? 'No se pudo conectar con tu cuenta. Inténtalo de nuevo.',
  );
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
  check(await authClient.signIn.email(input));
}

export async function signUp(input: SignUpInput) {
  queryClient.clear();
  check(await authClient.signUp.email(input));
}

export async function updateProfile({ name, symbol }: ProfileInput) {
  check(await authClient.updateUser({ name, image: toImage(symbol) }));
}

/** Whoever was signed in somewhere else with the old one has to sign in again. */
export async function changePassword({ current, next }: PasswordInput) {
  check(
    await authClient.changePassword({
      currentPassword: current,
      newPassword: next,
      revokeOtherSessions: true,
    }),
  );
}

/** Deletes the user and everything they recorded. There is no way back. */
export async function deleteUser({ password }: DeleteUserInput) {
  check(await authClient.deleteUser({ password }));
  queryClient.clear();
}

export async function signOut() {
  check(await authClient.signOut());
  // The next person to use this device must not see this user's data.
  queryClient.clear();
}

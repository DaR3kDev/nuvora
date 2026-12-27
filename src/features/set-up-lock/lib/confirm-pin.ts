import { checkPin, useLockStore } from '~/entities/app-lock';

/** Rejects with a message for the user when the PIN is wrong or too many were tried. */
export async function confirmPin(pin: string) {
  if (await checkPin(pin)) return;
  if (Date.now() < useLockStore.getState().attempts.blockedUntil) {
    throw new Error('Demasiados intentos. Espera un momento y vuelve a probar.');
  }
  throw new Error('El PIN actual no es correcto.');
}

import { checkPin, isExhausted, useLockStore } from '~/entities/app-lock';

/** Rejects with a message for the user when the PIN is wrong or too many were tried. */
export async function confirmPin(pin: string) {
  if (await checkPin(pin)) return;
  const { attempts } = useLockStore.getState();
  if (isExhausted(attempts)) {
    throw new Error('Demasiados intentos. Cierra la sesión y entra de nuevo para crear otro PIN.');
  }
  if (Date.now() < attempts.blockedUntil) {
    throw new Error('Demasiados intentos. Espera un momento y vuelve a probar.');
  }
  throw new Error('El PIN actual no es correcto.');
}

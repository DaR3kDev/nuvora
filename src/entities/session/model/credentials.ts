import * as z from 'zod';

import { avatarSymbols, toSymbol } from './avatar';
import { isCommonPassword } from './common-password';
import { isCode } from './recovery-code';
import { usernameSchema } from './username';

export const COMMON_PASSWORD = 'Esa contraseña es de las más usadas. Elige otra.';

export const signInSchema = z.object({
  /** A username, or the email of who registered with one. */
  user: z.string().trim().min(1, 'Escribe tu usuario.'),
  password: z.string().min(1, 'Escribe tu contraseña.'),
});
export type SignInInput = z.infer<typeof signInSchema>;

const name = z
  .string()
  .trim()
  .min(1, 'Escribe tu nombre.')
  .max(60, 'El nombre admite máximo 60 caracteres.');
const newPassword = z
  .string()
  .min(8, 'La contraseña necesita mínimo 8 caracteres.')
  .max(128, 'La contraseña admite máximo 128 caracteres.')
  .refine((password) => !isCommonPassword(password), COMMON_PASSWORD);

export const signUpSchema = z.object({ username: usernameSchema, password: newPassword });
export type SignUpInput = z.infer<typeof signUpSchema>;

export const profileSchema = z.object({
  name,
  /** Empty while who registered with an email does not choose one. */
  username: z.union([z.literal(''), usernameSchema]),
  symbol: z.enum(avatarSymbols).nullable(),
});
/** What the server accepts of a user, however it is asked. The rest of the fields are not its own. */
export const storedUserSchema = z.object({
  name: name.optional(),
  image: z
    .string()
    .refine((image) => toSymbol(image) !== null, 'Ese dibujo no existe.')
    .nullish(),
});

/** Once chosen it can change, but not be left empty. */
export const namedProfileSchema = profileSchema.extend({ username: usernameSchema });
export type ProfileInput = z.infer<typeof profileSchema>;

export const passwordSchema = z
  .object({
    current: z.string().min(1, 'Escribe tu contraseña actual.'),
    next: newPassword,
  })
  .refine(({ current, next }) => current !== next, {
    path: ['next'],
    message: 'Elige una distinta de la actual.',
  });
export type PasswordInput = z.infer<typeof passwordSchema>;

/** To confirm who it is before something delicate. */
export const ownPasswordSchema = z.object({
  password: z.string().min(1, 'Escribe tu contraseña.'),
});
export type OwnPasswordInput = z.infer<typeof ownPasswordSchema>;

/** Checked by the form before sending and by the API before changing the password. */
export const recoverSchema = z.object({
  user: z.string().trim().min(1, 'Escribe tu usuario.').max(254),
  code: z.string().max(40).refine(isCode, 'El código tiene 16 letras y números.'),
  password: newPassword,
});
export type RecoverInput = z.infer<typeof recoverSchema>;

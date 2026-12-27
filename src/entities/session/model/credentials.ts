import * as z from 'zod';

import { avatarSymbols } from './avatar';

const email = z.string().trim().pipe(z.email('Escribe un correo válido, como ana@correo.com.'));

export const signInSchema = z.object({
  email,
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
  .max(128, 'La contraseña admite máximo 128 caracteres.');

export const signUpSchema = z.object({ name, email, password: newPassword });
export type SignUpInput = z.infer<typeof signUpSchema>;

export const profileSchema = z.object({ name, symbol: z.enum(avatarSymbols).nullable() });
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

export const deleteUserSchema = z.object({
  password: z.string().min(1, 'Escribe tu contraseña.'),
});
export type DeleteUserInput = z.infer<typeof deleteUserSchema>;

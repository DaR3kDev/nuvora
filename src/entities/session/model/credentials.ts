import * as z from 'zod';

const email = z.string().trim().pipe(z.email('Escribe un correo válido, como ana@correo.com.'));

export const signInSchema = z.object({
  email,
  password: z.string().min(1, 'Escribe tu contraseña.'),
});
export type SignInInput = z.infer<typeof signInSchema>;

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Escribe tu nombre.')
    .max(60, 'El nombre admite máximo 60 caracteres.'),
  email,
  password: z
    .string()
    .min(8, 'La contraseña necesita mínimo 8 caracteres.')
    .max(128, 'La contraseña admite máximo 128 caracteres.'),
});
export type SignUpInput = z.infer<typeof signUpSchema>;

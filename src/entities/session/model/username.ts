import * as z from 'zod';

export const MIN_USERNAME = 3;
export const MAX_USERNAME = 30;

/** Without accents or capitals, so "José" and "jose" are the same person. */
export const foldUsername = (username: string) =>
  username.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Never has an "@", which tells it apart from an email. */
export const isUsername = (username: string) => /^[a-z0-9._-]+$/.test(foldUsername(username));

export const usernameSchema = z
  .string()
  .trim()
  .min(MIN_USERNAME, `El usuario necesita mínimo ${MIN_USERNAME} caracteres.`)
  .max(MAX_USERNAME, `El usuario admite máximo ${MAX_USERNAME} caracteres.`)
  .refine(isUsername, 'Usa letras, números, puntos o guiones, sin espacios.');

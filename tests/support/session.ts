import { newId } from './database';

process.env.BETTER_AUTH_SECRET = 'solo-para-las-pruebas-de-nuvora-1234';
process.env.BETTER_AUTH_URL = 'http://localhost:8081';

const { getAuth } = await import('~/server/auth/auth');

export const password = 'clave-de-prueba';
export const email = () => `${newId()}@example.com`;

let visits = 0;
/** The limits of attempts are by address: without one, each request comes from another. */
function newAddress() {
  visits += 1;
  return `10.1.${visits >> 8}.${visits & 255}`;
}

/** Writes to Better Auth, as the app does. */
export const post = (path: string, body: object, cookie = '', address = newAddress()) =>
  getAuth().handler(
    new Request(`http://localhost:8081/api/auth/${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'http://localhost:8081',
        cookie,
        'x-real-ip': address,
      },
      body: JSON.stringify(body),
    }),
  );

export const cookieOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((value) => value.split(';')[0])
    .join('; ');

/** Someone new, already inside. */
export async function signUp() {
  const response = await post('sign-up/email', { name: 'Ana', email: email(), password });
  const { user } = await response.json();
  return { userId: user.id as string, cookie: cookieOf(response) };
}

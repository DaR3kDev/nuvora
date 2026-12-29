import { test } from 'node:test';

import { avatarSymbols, toImage, toSymbol } from '~/entities/session/model/avatar';
import { isCommonPassword } from '~/entities/session/model/common-password';
import {
  passwordSchema,
  signUpSchema,
  storedUserSchema,
} from '~/entities/session/model/credentials';
import { describeDevice } from '~/entities/session/model/device';
import { foldCode, isCode, newCode } from '~/entities/session/model/recovery-code';
import { foldUsername, isUsername } from '~/entities/session/model/username';

import { expect } from '../support/expect';

test('a recovery code can be copied by hand', () => {
  const codes = Array.from({ length: 200 }, newCode);
  expect(new Set(codes).size).toBe(200);
  expect(
    codes.every((code) => /^([0-9A-HJKMNP-TV-Z]{4}-){3}[0-9A-HJKMNP-TV-Z]{4}$/.test(code)),
  ).toBe(true);
  expect(codes.every(isCode)).toBe(true);
  // An O for a zero, and an I or an L for a one.
  expect(foldCode('oil0 abcd-efgh')).toBe('0110ABCDEFGH');
  expect(['', 'ABCD', '7KQ2-M9XA-7KQ2-M9X!'].some(isCode)).toBe(false);
});

test('a username is the same with or without accents and capitals', () => {
  expect(foldUsername(' José.Pérez ')).toBe('jose.perez');
  expect(['jose_1', 'Ñandú', 'a.b-c'].every(isUsername)).toBe(true);
  expect(['jose@perez', 'jose perez', '<b>', ''].some(isUsername)).toBe(false);
});

test('asks for a password that is new and long enough', () => {
  const signUp = (password: string) =>
    signUpSchema.safeParse({ username: 'ana', password }).success;
  expect([signUp('1234567'), signUp('mi-perro-8'), signUp('a'.repeat(129))]).toEqual([
    false,
    true,
    false,
  ]);
  const change = { current: 'una-clave', next: 'una-clave' };
  expect(passwordSchema.safeParse(change).success).toBe(false);
});

test('every drawing can be saved and read, and nothing else is one', () => {
  for (const symbol of avatarSymbols) {
    expect(toSymbol(toImage(symbol))).toBe(symbol);
    expect(storedUserSchema.safeParse({ image: toImage(symbol) }).success).toBe(true);
  }
  expect([toSymbol('https://example.com/a.png'), toSymbol('symbol:nada'), toSymbol(null)]).toEqual([
    null,
    null,
    null,
  ]);
});

test('knows the passwords that are tried first, and lets the others pass', () => {
  const common = [
    ...['12345678', '87654321', '1234567890', '0987654321', '11111111', 'abcdefgh', '12341234'],
    ...['Password1', 'contraseña', 'Contraseña123', 'colombia2026!', 'qwertyuiop', '1q2w3e4r'],
    ...['nuvora123', 'teamo123', 'a12345678', 'Holamundo.'],
  ];
  expect(common.filter((password) => !isCommonPassword(password))).toEqual([]);
  const good = [
    'mi-perro-8',
    'clave-de-prueba',
    'colombia8391',
    'cafe con pan',
    'xK2f9_qPzz',
    '28041993',
  ];
  expect(good.filter(isCommonPassword)).toEqual([]);
});

const CHROME = 'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

test('says where a session is open', () => {
  const cases: [string | null, string][] = [
    [`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${CHROME}`, 'Chrome en Windows'],
    [`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${CHROME} Edg/140.0.0.0`, 'Edge en Windows'],
    [`Mozilla/5.0 (Linux; Android 10; K) ${CHROME}`, 'Chrome en Android'],
    [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/604.1',
      'Safari en iPhone',
    ],
    ['Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0', 'Firefox en Linux'],
    ['okhttp/4.12.0', 'App en Android'],
    ['curl/8.0', 'Dispositivo desconocido'],
    [null, 'Dispositivo desconocido'],
  ];
  expect(cases.map(([text]) => describeDevice(text).name)).toEqual(cases.map(([, name]) => name));
  expect(describeDevice('okhttp/4.12.0').isApp).toBe(true);
});

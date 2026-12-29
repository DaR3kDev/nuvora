import { test } from 'node:test';

import {
  type Attempts,
  addFailure,
  attemptsSchema,
  isExhausted,
  noAttempts,
} from '~/entities/app-lock/model/attempts';
import { pinSchema } from '~/entities/app-lock/model/settings';

import { expect } from '../support/expect';

test('makes who guesses the PIN wait longer each time, until none is accepted', () => {
  const waits: number[] = [];
  let attempts: Attempts = noAttempts;
  while (!isExhausted(attempts)) {
    attempts = addFailure(attempts, 1000);
    waits.push(attempts.blockedUntil && (attempts.blockedUntil - 1000) / 1000);
  }
  expect(waits).toEqual([0, 0, 0, 0, 30, 60, 120, 240, 480, 960]);
  // What is saved in the phone cannot be a way of having more.
  expect(attemptsSchema.safeParse({ failures: -5, blockedUntil: 0 }).success).toBe(false);
});

test('rejects the PINs that are tried first', () => {
  const accepts = (pin: string) => pinSchema.safeParse(pin).success;
  expect(['111111', '123456', '654321', '12345', '1234567', '12a456'].some(accepts)).toBe(false);
  expect(['280419', '121212'].every(accepts)).toBe(true);
});

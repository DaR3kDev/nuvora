import { test } from 'node:test';

import { reminderSettingsSchema } from '~/entities/reminders/model/settings';

import { expect } from '../support/expect';

test('understands the reminders saved by an older version', () => {
  const old = { userId: 'ana', payments: true, daily: 20 };
  expect(reminderSettingsSchema.parse(old)).toEqual({
    ...old,
    times: 1,
    budgets: false,
    monthEnd: false,
  });
});

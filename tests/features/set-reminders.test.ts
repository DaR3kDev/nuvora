import { test } from 'node:test';

import { reminderSettingsSchema } from '~/entities/reminders/model/settings';
import { usualReminders } from '~/features/set-reminders/model/usual';

import { expect } from '../support/expect';

test('a yes turns on reminders that can be saved', () => {
  const settings = { userId: 'ana', ...usualReminders };
  expect(reminderSettingsSchema.parse(settings)).toEqual(settings);
});

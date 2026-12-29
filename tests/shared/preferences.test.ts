import { test } from 'node:test';

import { homeSections, schema } from '~/shared/preferences/schema';

import { expect } from '../support/expect';

test('starts with something in everything', () => {
  const { logo, sectionOrder, hiddenSections, mode } = schema.parse({});
  expect([logo, mode, hiddenSections]).toEqual(['rabbit', 'system', []]);
  expect(sectionOrder).toEqual([...homeSections]);
});

test('what is no longer valid does not lose the rest', () => {
  // As version 2.2.0 had it while it was being made.
  const saved = schema.parse({
    logo: 'violet',
    accent: 'teal',
    pocketLooks: { a: { color: 'x' } },
  });
  expect([saved.logo, saved.accent]).toEqual(['rabbit', 'teal']);
  expect(saved.pocketLooks.a.color).toBe(undefined);
});

test('keeps the order that was chosen, and makes room for what is new', () => {
  const chosen = ['recent', 'shortcuts', 'budgets', 'salary', 'categories'];
  expect(schema.parse({ sectionOrder: chosen }).sectionOrder).toEqual(['streak', ...chosen]);
  const whole = [...homeSections].reverse();
  expect(schema.parse({ sectionOrder: whole }).sectionOrder).toEqual(whole);
});

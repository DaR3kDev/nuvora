import { test } from 'node:test';

import { salaryTemplates } from '~/entities/salary-plan/model/templates';

import { newId, newUser } from '../../support/database';
import { expect, failure } from '../../support/expect';

const { categoryRepository } = await import('~/server/repositories/categories');

test('starts with the categories that the templates of the salary ask for', async () => {
  const { userId } = await newUser();
  const names = (await categoryRepository.list(userId)).map(({ name }) => name);
  const asked = salaryTemplates.flatMap(({ parts }) =>
    parts.flatMap(({ categories }) => categories),
  );
  expect(asked.filter((name) => !names.includes(name))).toEqual([]);
});

test('saving twice is saving once, unless something changed', async () => {
  const { userId } = await newUser();
  const pets = { id: newId(), name: 'Mascotas', type: 'expense', icon: 'pets' };
  await categoryRepository.create(userId, pets);
  await categoryRepository.create(userId, pets);
  const saved = (await categoryRepository.list(userId)).filter(({ name }) => name === 'Mascotas');
  expect(saved.length).toBe(1);
  expect(await failure(categoryRepository.create(userId, { ...pets, icon: 'dogs' }))).toContain(
    'otros datos',
  );
  // Knowing the id of someone else's does not say that it exists.
  const other = await newUser();
  expect(await failure(categoryRepository.create(other.userId, pets))).toContain('ya no existe');
});

test('one with movements stays, and stays as what it is', async () => {
  const { userId, category, spend } = await newUser();
  const [used, free] = [category('Mercado'), category('Salud')];
  await spend(1, 'Mercado', '2026-05-01');
  const income = { name: 'Mercado', type: 'income', icon: 'cart' };
  expect(await failure(categoryRepository.remove(userId, used))).toContain('tiene movimientos');
  expect(await failure(categoryRepository.update(userId, used, income))).toContain('el tipo');
  expect(await failure(categoryRepository.update(userId, free, income))).toBe('no falló');
  expect(await failure(categoryRepository.remove(userId, free))).toBe('no falló');
});

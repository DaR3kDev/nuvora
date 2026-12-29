import assert from 'node:assert/strict';
import { test } from 'node:test';

import { suggestIcon } from '~/entities/category/model/suggest-icon';

test('the name of a category brings its icon', () => {
  const expected = {
    Mascotas: 'pets',
    'Comida del perro': 'pets',
    'Gasolina de la moto': 'fuel',
    Peluquería: 'beauty',
    Pañales: 'baby',
    Gas: 'bills',
    Café: 'coffee',
    Pantalla: undefined,
    Gastos: undefined,
    'Otros gastos': undefined,
    '': undefined,
  };
  for (const [name, icon] of Object.entries(expected)) assert.equal(suggestIcon(name), icon, name);
});

import { expect, it } from 'vitest';
import { TYPE_NAMES } from '../../data/typeChart';
import { TYPE_ICONS } from './typeIcons';

it('todos os 18 tipos têm ícone no miolo da roleta', () => {
  expect(TYPE_NAMES.filter((type) => !TYPE_ICONS[type])).toEqual([]);
});

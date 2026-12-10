import { expect, it } from 'vitest';
import { TYPE_NAMES } from '../../data/typeChart';
import { TYPE_ICON_PATHS } from './typeIconPaths';

it('todos os 18 tipos têm ícone', () => {
  expect(TYPE_NAMES.filter((type) => !TYPE_ICON_PATHS[type]?.length)).toEqual([]);
});

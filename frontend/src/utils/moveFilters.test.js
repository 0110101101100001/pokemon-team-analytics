import { describe, expect, it } from 'vitest';
import MOVE_LIST from '../data/moves.json';
import { TARGET_GROUPS, TARGET_LABELS, matchesMoveFilters } from './moveFilters';

const move = (overrides) => ({ power: 80, generation: 2, target: 'normal', priority: 0, flags: ['contact', 'bite'], ...overrides });

describe('matchesMoveFilters', () => {
  it('sem filtros aceita tudo', () => {
    expect(matchesMoveFilters(move(), {})).toBe(true);
  });

  it('separa as faixas de poder nas bordas', () => {
    expect(matchesMoveFilters(move({ power: 60 }), { power: 'low' })).toBe(true);
    expect(matchesMoveFilters(move({ power: 61 }), { power: 'low' })).toBe(false);
    expect(matchesMoveFilters(move({ power: 61 }), { power: 'mid' })).toBe(true);
    expect(matchesMoveFilters(move({ power: 121 }), { power: 'max' })).toBe(true);
    expect(matchesMoveFilters(move({ power: null }), { power: 'none' })).toBe(true);
    expect(matchesMoveFilters(move({ power: null }), { power: 'low' })).toBe(false);
  });

  it('filtra por geração vinda do select (texto)', () => {
    expect(matchesMoveFilters(move(), { generation: '2' })).toBe(true);
    expect(matchesMoveFilters(move(), { generation: '3' })).toBe(false);
  });

  it('agrupa os alvos', () => {
    expect(matchesMoveFilters(move({ target: 'any' }), { target: 'one' })).toBe(true);
    expect(matchesMoveFilters(move({ target: 'allAdjacentFoes' }), { target: 'two' })).toBe(true);
    expect(matchesMoveFilters(move({ target: 'allAdjacent' }), { target: 'all' })).toBe(true);
    expect(matchesMoveFilters(move({ target: 'self' }), { target: 'one' })).toBe(false);
  });

  it('exige todas as marcas escolhidas e trata prioridade pelo número', () => {
    expect(matchesMoveFilters(move(), { flags: ['contact', 'bite'] })).toBe(true);
    expect(matchesMoveFilters(move(), { flags: ['contact', 'punch'] })).toBe(false);
    expect(matchesMoveFilters(move({ priority: 1 }), { flags: ['priority'] })).toBe(true);
    expect(matchesMoveFilters(move({ priority: -3 }), { flags: ['priority'] })).toBe(false);
  });
});

describe('moves.json', () => {
  it('todo golpe tem um alvo conhecido e com grupo', () => {
    const grouped = new Set(TARGET_GROUPS.flatMap((group) => group.targets));
    for (const [slug, , , , , , , , target, flags] of MOVE_LIST) {
      expect(TARGET_LABELS[target], slug).toBeTruthy();
      expect(grouped.has(target), slug).toBe(true);
      expect(Array.isArray(flags), slug).toBe(true);
    }
  });
});

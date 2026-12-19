import { describe, expect, it } from 'vitest';
import {
  formatPoints, metaSpeeds, natureShares, parseSpread, showdownBuildText, speedStat, speedTiers, spreadShares,
} from './championsStats';

describe('velocidade no Champions', () => {
  it('bate com a tabela de referência (32 pontos equivalem a 252 EVs)', () => {
    expect(speedTiers(130)).toMatchObject({ neutral: 182, positive: 200, scarf: 300, tailwind: 400 });
    expect(speedTiers(110)).toMatchObject({ neutral: 162, positive: 178, scarf: 267 });
  });

  it('Trick Room usa zero pontos e natureza negativa', () => {
    expect(speedTiers(30).trickRoom).toBe(Math.floor(50 * 0.9));
    expect(speedStat(30)).toBe(50);
  });

  it('soma os spreads que dão a mesma velocidade', () => {
    const speeds = metaSpeeds(85, {
      'Adamant:32/32/0/0/2/0': 40, 'Brave:32/32/0/0/2/0': 5, 'Jolly:2/32/0/0/0/32': 30, 'Adamant:32/32/0/0/0/2': 10, Other: 15,
    });
    expect(speeds[0]).toEqual({ speed: 105, percent: 40 });
    expect(speeds.find((row) => row.speed === 150)).toEqual({ speed: 150, percent: 30 });
    expect(speeds.find((row) => row.speed === 107)).toEqual({ speed: 107, percent: 10 });
    expect(speeds.find((row) => row.speed === 94)).toEqual({ speed: 94, percent: 5 });
  });
});

describe('pontos de atributo', () => {
  it('lê o spread do chaos e formata só os atributos com pontos', () => {
    const spread = parseSpread('Adamant:32/32/0/0/2/0');
    expect(spread.nature).toBe('Adamant');
    expect(formatPoints(spread.points)).toBe('32 HP / 32 Atq / 2 DefE');
    expect(parseSpread('Other')).toBeNull();
    expect(formatPoints({})).toBe('Sem pontos');
  });

  it('agrega naturezas e ignora "Other" nos spreads', () => {
    const spreads = { 'Adamant:32/32/0/0/2/0': 30, 'Adamant:32/32/0/0/0/2': 20, 'Jolly:2/32/0/0/0/32': 10, Other: 40 };
    expect(natureShares(spreads, 6)).toEqual([{ name: 'Adamant', percent: 50 }, { name: 'Jolly', percent: 10 }]);
    expect(spreadShares(spreads, 2).map((spread) => spread.key)).toEqual(['Adamant:32/32/0/0/2/0', 'Adamant:32/32/0/0/0/2']);
  });
});

describe('texto para o Showdown', () => {
  it('segue o formato de importação, no nível 50', () => {
    const text = showdownBuildText('Rillaboom', {
      item: 'Assault Vest', ability: 'Grassy Surge', moves: ['Grassy Glide', 'Fake Out', 'Wood Hammer', 'High Horsepower'],
    });
    expect(text).toBe([
      'Rillaboom @ Assault Vest', 'Ability: Grassy Surge', 'Level: 50',
      '- Grassy Glide', '- Fake Out', '- Wood Hammer', '- High Horsepower',
    ].join('\n'));
  });
});

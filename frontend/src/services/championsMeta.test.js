import { describe, expect, it, vi } from 'vitest';

// Supabase falso: cada tabela é uma lista, e a consulta aplica eq, order e limit como o PostgREST.
const { tables } = vi.hoisted(() => ({
  tables: {
    champions_formats: [
      { id: 'gen9championsvgc2026regmc', label: 'VGC 2026 Reg M-C', regulation: 'M-C', mode: 'doubles', active: false, start_date: '2026-11-01' },
      { id: 'gen9championsbssregmd', label: 'BSS Reg M-D', regulation: 'M-D', mode: 'singles', active: true, start_date: '2026-12-01' },
      { id: 'gen9championsbssregmc', label: 'BSS Reg M-C', regulation: 'M-C', mode: 'singles', active: true, start_date: '2026-11-01' },
      { id: 'gen9championsvgc2026regmd', label: 'VGC 2026 Reg M-D', regulation: 'M-D', mode: 'doubles', active: true, start_date: '2026-12-01' },
    ],
    champions_usage_snapshots: [
      { format_id: 'gen9championsvgc2026regmd', snapshot_date: '2026-12-18', rank: 1 },
      { format_id: 'gen9championsvgc2026regmd', snapshot_date: '2026-12-22', rank: 1 },
    ],
    champions_team_summary: [
      { format_id: 'gen9championsvgc2026regmd', computed_at: '2026-12-19T23:00:00+00:00', teams: 7135 },
      { format_id: 'gen9championsvgc2026regmc', computed_at: '2026-12-20T01:00:00+00:00', teams: 5200 },
    ],
    smogon_stats: [
      { tier: 'gen9championsbssregmc', date_month: '2026-11-01' },
      { tier: 'gen9championsvgc2026regmc', date_month: '2026-11-01' },
    ],
  },
}));

vi.mock('./supabase', () => ({
  supabase: {
    from(table) {
      let data = [...(tables[table] ?? [])];
      const query = {
        select: () => query,
        eq(column, value) { data = data.filter((row) => row[column] === value); return query; },
        order(column, { ascending = true } = {}) {
          data.sort((a, b) => String(a[column]).localeCompare(String(b[column])) * (ascending ? 1 : -1));
          return query;
        },
        limit(size) { data = data.slice(0, size); return query; },
        then: (resolve) => resolve({ data, error: null }),
      };
      return query;
    },
  },
}));

const {
  baseSpecies, defaultFormat, fetchChampionsFormats, inRoster, isMega, previousFormat, rosterIds,
} = await import('./championsMeta');

describe('formatos do Champions', () => {
  it('os atuais com dados primeiro (o mais novo antes, duplas antes de simples), depois os sem dados e os encerrados', async () => {
    const formats = await fetchChampionsFormats();
    expect(formats.map((format) => format.id)).toEqual([
      'gen9championsvgc2026regmd', 'gen9championsbssregmc', 'gen9championsbssregmd', 'gen9championsvgc2026regmc',
    ]);
    expect(formats.map((format) => format.optionLabel)).toEqual([
      'VGC 2026 Reg M-D (atual)', 'BSS Reg M-C (atual)', 'BSS Reg M-D (atual)', 'VGC 2026 Reg M-C',
    ]);
  });

  it('cada formato traz as datas dos próprios dados, que viram a chave do cache', async () => {
    const [vgc, bss] = await fetchChampionsFormats();
    expect(vgc.data).toEqual({
      usageMonth: null, snapshots: 2, snapshotDate: '2026-12-22', teams: 7135, teamsAt: '2026-12-19T23:00:00+00:00',
    });
    expect(bss.data).toMatchObject({ usageMonth: '2026-11', snapshots: 0, teams: 0 });
  });

  it('o padrão é o atual mais novo com dados; o anterior é a regulation de antes no mesmo modo', async () => {
    const formats = await fetchChampionsFormats();
    const byId = (id) => formats.find((format) => format.id === id);
    expect(defaultFormat(formats).id).toBe('gen9championsvgc2026regmd');
    expect(defaultFormat([byId('gen9championsbssregmd')]).id).toBe('gen9championsbssregmd');
    expect(previousFormat(formats, byId('gen9championsvgc2026regmd')).id).toBe('gen9championsvgc2026regmc');
    expect(previousFormat(formats, byId('gen9championsbssregmd')).id).toBe('gen9championsbssregmc');
    expect(previousFormat(formats, byId('gen9championsbssregmc'))).toBeNull();
  });
});

describe('nomes do Champions', () => {
  it('separa a espécie base das Megas, no nome do Smogon e no da PokéAPI', () => {
    expect(baseSpecies('Charizard-Mega-Y')).toBe('Charizard');
    expect(baseSpecies('Golisopod-Mega')).toBe('Golisopod');
    expect(baseSpecies('charizard-mega-x')).toBe('charizard');
    expect(baseSpecies('Meganium')).toBe('Meganium');
    expect(isMega('Floette-Mega')).toBe(true);
    expect(isMega('Ninetales-Alola')).toBe(false);
  });

  it('o roster lista espécies: a Mega é legal quando a base é, e as formas regionais contam pelo nome', () => {
    const ids = rosterIds([{ pokemon: 'Charizard' }, { pokemon: 'Ninetales-Alola' }]);
    expect(inRoster(ids, 'Charizard-Mega-Y')).toBe(true);
    expect(inRoster(ids, 'charizard-mega-y')).toBe(true);
    expect(inRoster(ids, 'ninetales-alola')).toBe(true);
    expect(inRoster(ids, 'Ninetales')).toBe(false);
    expect(inRoster(ids, 'Heatran')).toBe(false);
  });
});

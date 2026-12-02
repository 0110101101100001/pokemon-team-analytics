import { describe, expect, it } from 'vitest';
import { spriteGroups } from './spriteGames';

const RAW = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';
const CDN = 'https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon';
const V = `${RAW}/versions`;

// Recorte do formato de /pokemon/{id} do Metapod (#11).
const metapod = {
  front_default: `${RAW}/11.png`,
  front_shiny: `${RAW}/shiny/11.png`,
  other: {
    'official-artwork': { front_default: `${RAW}/other/official-artwork/11.png`, front_shiny: `${RAW}/other/official-artwork/shiny/11.png` },
    home: { front_default: null, front_shiny: null },
    dream_world: { front_default: `${RAW}/other/dream-world/11.svg`, front_female: null },
    showdown: { front_default: `${RAW}/other/showdown/11.gif`, front_shiny: `${RAW}/other/showdown/shiny/11.gif` },
  },
  versions: {
    'generation-i': {
      'red-blue': { front_default: `${V}/generation-i/red-blue/11.png`, front_transparent: `${V}/generation-i/red-blue/transparent/11.png` },
      // Sem a versão transparente: o modal apaga o fundo branco.
      yellow: { front_default: `${V}/generation-i/yellow/11.png`, front_transparent: null },
    },
    'generation-ii': {
      crystal: {
        front_default: `${V}/generation-ii/crystal/11.png`,
        front_transparent: `${V}/generation-ii/crystal/transparent/11.png`,
        front_shiny: `${V}/generation-ii/crystal/shiny/11.png`,
        front_shiny_transparent: `${V}/generation-ii/crystal/transparent/shiny/11.png`,
        animated: { front_default: `${V}/generation-ii/crystal/animated/11.gif`, front_shiny: null },
      },
    },
    'generation-vi': {
      'x-y': { front_default: `${V}/generation-vi/x-y/11.png` },
      // Arquivo de outro Pokémon: a entrada não pode aparecer.
      'omega-ruby-alpha-sapphire': { front_default: `${V}/generation-vi/omega-ruby-alpha-sapphire/10.png` },
    },
  },
};

const ids = ({ groups }) => groups.map((group) => [group.label, group.entries.map((entry) => entry.id)]);
const entry = (result, id) => result.groups.flatMap((group) => group.entries).find((item) => item.id === id);

describe('sprites por geração', () => {
  it('mostra só as entradas com URL e esconde grupos vazios', () => {
    expect(ids(spriteGroups(metapod, { pokemonId: 11 }))).toEqual([
      ['Outros', ['default', 'artwork', 'dream-world', 'showdown']],
      ['Geração 1', ['red-blue', 'yellow']],
      ['Geração 2', ['crystal', 'crystal-animated']],
      ['Geração 6', ['x-y']],
    ]);
  });

  it('em shiny, some quem não tem a versão shiny (Gen 1, Dream World, animado do Crystal)', () => {
    expect(ids(spriteGroups(metapod, { shiny: true, pokemonId: 11 }))).toEqual([
      ['Outros', ['default', 'artwork', 'showdown']],
      ['Geração 2', ['crystal']],
    ]);
  });

  it('nas Gerações 1 e 2 usa a versão transparente; sem ela, marca o fundo branco para apagar', () => {
    const result = spriteGroups(metapod, { pokemonId: 11 });
    expect(entry(result, 'red-blue')).toMatchObject({
      urls: [`${CDN}/versions/generation-i/red-blue/transparent/11.png`, `${V}/generation-i/red-blue/transparent/11.png`],
      whiteBackground: false,
    });
    expect(entry(result, 'yellow')).toMatchObject({ whiteBackground: true });
    expect(entry(spriteGroups(metapod, { shiny: true, pokemonId: 11 }), 'crystal').urls[1]).toBe(`${V}/generation-ii/crystal/transparent/shiny/11.png`);
  });

  it('os renders da Geração 6 em diante são arte (escala contínua), não pixel art', () => {
    const result = spriteGroups(metapod, { pokemonId: 11 });
    expect(entry(result, 'x-y').kind).toBe('art');
    expect(entry(result, 'crystal').kind).toBe('pixel');
  });

  it('aceita os arquivos .webp (BDSP e jogos recentes)', () => {
    const bdsp = { versions: { 'generation-viii': { 'brilliant-diamond-shining-pearl': { front_default: `${V}/generation-viii/brilliant-diamond-shining-pearl/11.webp` } } } };
    const result = spriteGroups(bdsp, { pokemonId: 11 });
    expect(result.rejected).toEqual([]);
    expect(ids(result)).toEqual([['Geração 8', ['brilliant-diamond-shining-pearl']]]);
  });

  it('descarta e lista o arquivo que não é do Pokémon aberto', () => {
    expect(spriteGroups(metapod, { pokemonId: 11 }).rejected).toEqual([
      { id: 'omega-ruby-alpha-sapphire', url: `${V}/generation-vi/omega-ruby-alpha-sapphire/10.png` },
    ]);
  });

  it('o animado do Crystal guarda o quadro parado transparente', () => {
    expect(entry(spriteGroups(metapod, { pokemonId: 11 }), 'crystal-animated')).toMatchObject({
      animated: true,
      stillUrls: [`${CDN}/versions/generation-ii/crystal/transparent/11.png`, `${V}/generation-ii/crystal/transparent/11.png`],
      whiteBackground: false,
    });
  });

  it('GIF sem versão parada (Showdown) sai como animado e sem quadro parado', () => {
    expect(entry(spriteGroups(metapod, { pokemonId: 11 }), 'showdown')).toMatchObject({ animated: true, stillUrls: null });
  });

  it('põe a fêmea logo depois do sprite padrão de cada jogo que a tem', () => {
    const venusaur = {
      front_default: `${RAW}/3.png`,
      front_female: `${RAW}/female/3.png`,
      front_shiny: `${RAW}/shiny/3.png`,
      front_shiny_female: `${RAW}/shiny/female/3.png`,
      other: { 'official-artwork': { front_default: `${RAW}/other/official-artwork/3.png` } },
      versions: {
        'generation-v': {
          'black-white': {
            front_default: `${V}/generation-v/black-white/3.png`,
            front_female: `${V}/generation-v/black-white/female/3.png`,
            animated: { front_default: `${V}/generation-v/black-white/animated/3.gif`, front_female: `${V}/generation-v/black-white/animated/female/3.gif` },
          },
        },
      },
    };
    const result = spriteGroups(venusaur, { pokemonId: 3 });
    expect(ids(result)).toEqual([
      ['Outros', ['default', 'default-female', 'artwork']],
      ['Geração 5', ['black-white', 'black-white-female', 'black-white-animated', 'black-white-animated-female']],
    ]);
    expect(entry(result, 'default-female')).toMatchObject({ label: 'Padrão ♀', urls: [`${CDN}/female/3.png`, `${RAW}/female/3.png`] });
    expect(entry(result, 'black-white-animated-female')).toMatchObject({
      animated: true,
      stillUrls: [`${CDN}/versions/generation-v/black-white/female/3.png`, `${V}/generation-v/black-white/female/3.png`],
    });
    expect(entry(spriteGroups(venusaur, { shiny: true, pokemonId: 3 }), 'default-female').urls[1]).toBe(`${RAW}/shiny/female/3.png`);
  });

  it('sem nada além do padrão, sobra só o grupo Outros', () => {
    expect(ids(spriteGroups({ front_default: `${RAW}/906.png`, other: {}, versions: {} }, { pokemonId: 906 }))).toEqual([['Outros', ['default']]]);
  });

  it('de costas, usa os campos back_* e some quem não tem costas (artes, X/Y)', () => {
    const withBacks = {
      ...metapod,
      back_default: `${RAW}/back/11.png`,
      back_shiny: `${RAW}/back/shiny/11.png`,
      other: { ...metapod.other, showdown: { ...metapod.other.showdown, back_default: `${RAW}/other/showdown/back/11.gif` } },
      versions: {
        ...metapod.versions,
        'generation-i': {
          'red-blue': { back_default: `${V}/generation-i/red-blue/back/11.png`, back_transparent: `${V}/generation-i/red-blue/transparent/back/11.png` },
        },
      },
    };
    expect(ids(spriteGroups(withBacks, { back: true, pokemonId: 11 }))).toEqual([
      ['Outros', ['default', 'showdown']],
      ['Geração 1', ['red-blue']],
    ]);
    expect(entry(spriteGroups(withBacks, { back: true, pokemonId: 11 }), 'red-blue').urls[1]).toBe(`${V}/generation-i/red-blue/transparent/back/11.png`);
    expect(ids(spriteGroups(withBacks, { back: true, shiny: true, pokemonId: 11 }))).toEqual([['Outros', ['default']]]);
  });

  it('esconde os jogos que não têm o número da espécie e o Black/White trocado do Silicobra', () => {
    const groups = ids(spriteGroups(metapod, { pokemonId: 11, speciesNumber: 843 }));
    expect(groups.map(([label]) => label)).toEqual(['Outros']);
    const bw = { versions: { 'generation-v': { 'black-white': { front_default: `${V}/generation-v/black-white/740.png` } } } };
    expect(ids(spriteGroups(bw, { pokemonId: 740, speciesNumber: 740 }))).toEqual([['Geração 5', ['black-white']]]);
    expect(ids(spriteGroups(metapod, { pokemonId: 11, speciesNumber: 11 }))).toEqual(ids(spriteGroups(metapod, { pokemonId: 11 })));
  });
});

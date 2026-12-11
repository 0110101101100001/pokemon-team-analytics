import { afterEach, describe, expect, it, vi } from 'vitest';
import { SPRITES_BASE, heroSpriteSources, isPixelSprite, originalImageUrl, preloadHeroSprite, resizedImageUrl, resizedSources } from './sprites';
import { SPRITE_STYLES } from '../preferences/preferences';

const RAW = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';
const CDN = `${SPRITES_BASE}/pokemon`;

// Recorte de /pokemon/25 da PokéAPI.
const pikachu = {
  id: 25,
  sprites: {
    front_default: `${RAW}/25.png`,
    front_shiny: `${RAW}/shiny/25.png`,
    versions: {
      'generation-v': {
        'black-white': { animated: { front_default: `${RAW}/versions/generation-v/black-white/animated/25.gif`, front_shiny: `${RAW}/versions/generation-v/black-white/animated/shiny/25.gif` } },
      },
    },
    other: {
      showdown: { front_default: `${RAW}/other/showdown/25.gif`, front_shiny: `${RAW}/other/showdown/shiny/25.gif` },
      'official-artwork': { front_default: `${RAW}/other/official-artwork/25.png`, front_shiny: `${RAW}/other/official-artwork/shiny/25.png` },
    },
  },
};

describe('heroSpriteSources', () => {
  it('destroca o animado de Black/White do Typhlosion de Hisui (normal e shiny vêm invertidos na PokéAPI)', () => {
    const animated = `${RAW}/versions/generation-v/black-white/animated`;
    const typhlosion = {
      id: 10233,
      species: { url: 'https://pokeapi.co/api/v2/pokemon-species/157/' },
      sprites: { versions: { 'generation-v': { 'black-white': { animated: {
        front_default: `${animated}/10233.gif`, front_shiny: `${animated}/shiny/10233.gif`,
        back_default: `${animated}/back/10233.gif`, back_shiny: `${animated}/back/shiny/10233.gif`,
      } } } } },
    };
    expect(heroSpriteSources(typhlosion, { style: '2d-animated' })[0]).toMatch(/animated\/shiny\/10233\.gif$/);
    expect(heroSpriteSources(typhlosion, { style: '2d-animated', shiny: true })[0]).toMatch(/animated\/10233\.gif$/);
    // As costas estão certas.
    expect(heroSpriteSources(typhlosion, { style: '2d-animated', back: true })[0]).toMatch(/animated\/back\/10233\.gif$/);
  });

  it('pula o Black/White animado trocado do Silicobra e mantém os outros depois do nº 649', () => {
    const silicobra = {
      id: 843,
      species: { url: 'https://pokeapi.co/api/v2/pokemon-species/843/' },
      sprites: {
        front_default: `${RAW}/843.png`,
        versions: { 'generation-v': { 'black-white': { animated: { front_default: `${RAW}/versions/generation-v/black-white/animated/843.gif` } } } },
        other: { showdown: { front_default: `${RAW}/other/showdown/843.gif` } },
      },
    };
    const sources = heroSpriteSources(silicobra, { style: '2d-animated' });
    expect(sources.some((url) => url.includes('black-white'))).toBe(false);
    expect(sources[0]).toBe(`${CDN}/843.png`);
    expect(heroSpriteSources(pikachu, { style: '2d-animated' })[0]).toContain('black-white/animated/25.gif');
    const crabominable = {
      id: 740,
      species: { url: 'https://pokeapi.co/api/v2/pokemon-species/740/' },
      sprites: { versions: { 'generation-v': { 'black-white': { animated: { front_default: `${RAW}/versions/generation-v/black-white/animated/740.gif` } } } } },
    };
    expect(heroSpriteSources(crabominable, { style: '2d-animated' })[0]).toBe(`${CDN}/versions/generation-v/black-white/animated/740.gif`);
  });

  it('de costas, tenta os sprites back_* (sem arte oficial) e deixa os de frente de reserva', () => {
    const withBack = {
      ...pikachu,
      sprites: { ...pikachu.sprites, back_default: `${RAW}/back/25.png`, other: { ...pikachu.sprites.other, showdown: { ...pikachu.sprites.other.showdown, back_default: `${RAW}/other/showdown/back/25.gif` } } },
    };
    const sources = heroSpriteSources(withBack, { back: true });
    expect(sources[0]).toBe(`${CDN}/other/showdown/back/25.gif`);
    const firstFront = sources.findIndex((url) => !url.includes('/back/'));
    expect(sources.slice(0, firstFront).every((url) => isPixelSprite(url))).toBe(true);
    expect(sources.slice(firstFront)).toEqual(heroSpriteSources(withBack));
  });

  it('a fêmea usa os campos front_female e cai no sprite de sempre se eles falharem', () => {
    const venusaur = {
      id: 3,
      sprites: {
        front_default: `${RAW}/3.png`,
        front_female: `${RAW}/female/3.png`,
        front_shiny_female: `${RAW}/shiny/female/3.png`,
        other: {
          showdown: { front_default: `${RAW}/other/showdown/3.gif`, front_female: `${RAW}/other/showdown/female/3.gif` },
          home: { front_female: `${RAW}/other/home/female/3.png` },
        },
      },
    };
    expect(heroSpriteSources(venusaur, { female: true })[0]).toBe(`${CDN}/other/showdown/female/3.gif`);
    expect(originalImageUrl(heroSpriteSources(venusaur, { female: true, style: 'static' })[0])).toBe(`${CDN}/other/home/female/3.png`);
    expect(heroSpriteSources(venusaur, { female: true, style: '2d', shiny: true })[0]).toBe(`${CDN}/shiny/female/3.png`);
    expect(heroSpriteSources(venusaur, { female: true })).toContain(`${CDN}/other/showdown/3.gif`);
    // Sem sprite de fêmea na API, o pedido é ignorado.
    expect(heroSpriteSources(pikachu, { female: true })).toEqual(heroSpriteSources(pikachu));
  });

  it('cada estilo começa pelo próprio sprite, já pela CDN', () => {
    expect(heroSpriteSources(pikachu, { style: '2d' })[0]).toBe(`${CDN}/25.png`);
    expect(heroSpriteSources(pikachu, { style: '2d-animated' })[0]).toBe(`${CDN}/versions/generation-v/black-white/animated/25.gif`);
    expect(heroSpriteSources(pikachu, { style: '3d-animated' })[0]).toBe(`${CDN}/other/showdown/25.gif`);
    expect(originalImageUrl(heroSpriteSources(pikachu, { style: 'static' })[0])).toBe(`${CDN}/other/official-artwork/25.png`);
    expect(originalImageUrl(heroSpriteSources(pikachu, { style: 'home' })[0])).toBe(`${CDN}/other/home/25.png`);
    expect(originalImageUrl(heroSpriteSources(pikachu, { style: 'home', shiny: true })[0])).toBe(`${CDN}/other/home/shiny/25.png`);
  });

  it('HOME não tem costas: de costas vem a pixel art, e o HOME fica só de reserva de frente', () => {
    const sources = heroSpriteSources(pikachu, { style: 'home', back: true });
    expect(sources.some((url) => url.includes('/back/'))).toBe(true);
    expect(sources.findIndex((url) => url.includes('/back/'))).toBeLessThan(sources.findIndex((url) => url.includes('/other/home/')));
  });

  it('HOME e arte oficial não são pixel art', () => {
    expect(isPixelSprite(`${CDN}/other/home/25.png`)).toBe(false);
    expect(isPixelSprite(`${CDN}/other/official-artwork/25.png`)).toBe(false);
    expect(isPixelSprite(`${CDN}/25.png`)).toBe(true);
  });

  it('shiny troca todas as opções pela versão shiny', () => {
    const sources = heroSpriteSources(pikachu, { style: '2d-animated', shiny: true });
    expect(sources[0]).toBe(`${CDN}/versions/generation-v/black-white/animated/shiny/25.gif`);
    sources.forEach((url) => expect(url).toContain('/shiny/'));
  });

  it('2D animado depois do nº 649 (sem sprite de Black/White) cai no 2D parado', () => {
    const sprigatito = { id: 906, sprites: { front_default: `${RAW}/906.png`, versions: { 'generation-v': { 'black-white': { animated: { front_default: null } } } } } };
    expect(heroSpriteSources(sprigatito, { style: '2d-animated' })[0]).toBe(`${CDN}/906.png`);
  });

  it('sem os campos da PokéAPI, monta as URLs pelo número', () => {
    expect(heroSpriteSources({ id: 1 }, { style: '3d-animated' }).filter((url) => url.startsWith(CDN))).toEqual([
      `${CDN}/other/showdown/1.gif`, `${CDN}/other/official-artwork/1.png`, `${CDN}/1.png`,
    ]);
  });

  it('se a CDN recusar (limite do jsDelivr), tenta o mesmo sprite no GitHub antes de mudar de estilo', () => {
    const sources = heroSpriteSources(pikachu, { style: '2d-animated', shiny: true });
    expect(sources.slice(0, 2)).toEqual([
      `${CDN}/versions/generation-v/black-white/animated/shiny/25.gif`,
      `${RAW}/versions/generation-v/black-white/animated/shiny/25.gif`,
    ]);
  });

  it('estilo desconhecido (ou o antigo "animated") usa o 3D animado', () => {
    expect(heroSpriteSources(pikachu, { style: 'animated' })[0]).toBe(`${CDN}/other/showdown/25.gif`);
  });

  it('não repete URL e sempre tem reserva', () => {
    for (const { value } of SPRITE_STYLES) {
      const sources = heroSpriteSources(pikachu, { style: value });
      expect(new Set(sources).size).toBe(sources.length);
      expect(sources.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('isPixelSprite', () => {
  it('só a arte oficial é lisa', () => {
    expect(isPixelSprite(`${CDN}/other/official-artwork/25.png`)).toBe(false);
    expect(isPixelSprite(`${CDN}/25.png`)).toBe(true);
    expect(isPixelSprite(`${CDN}/other/showdown/25.gif`)).toBe(true);
  });
});

it('as quatro opções das Preferências batem com o banco', () => {
  expect(SPRITE_STYLES.map((option) => option.value)).toEqual(['2d', '2d-animated', '3d-animated', 'home', 'static']);
});

describe('preloadHeroSprite', () => {
  afterEach(() => vi.unstubAllGlobals());

  function fakeImages() {
    const created = [];
    vi.stubGlobal('Image', class {
      constructor() { created.push(this); }
    });
    return created;
  }

  it('pede a mesma URL que a ficha vai usar quando os dados chegarem, em todos os estilos', () => {
    fakeImages();
    for (const { value: style } of SPRITE_STYLES) {
      for (const shiny of [false, true]) {
        expect(preloadHeroSprite(25, { style, shiny })).toBe(heroSpriteSources(pikachu, { style, shiny })[0]);
      }
    }
  });

  it('baixa uma vez por URL, com prioridade alta', () => {
    const created = fakeImages();
    preloadHeroSprite(150, { style: 'static' });
    preloadHeroSprite(150, { style: 'static' });
    expect(created).toHaveLength(1);
    expect(originalImageUrl(created[0].src)).toBe(`${CDN}/other/official-artwork/150.png`);
    expect(created[0].fetchPriority).toBe('high');
  });

  it('a outra cor (para o botão Shiny) pode sair com prioridade baixa', () => {
    const created = fakeImages();
    preloadHeroSprite(151, { style: '2d', shiny: true, priority: 'low' });
    expect(created[0]).toMatchObject({ src: `${CDN}/shiny/151.png`, fetchPriority: 'low' });
  });

  it('sem número (Pokémon fora da grade) não faz nada', () => {
    const created = fakeImages();
    expect(preloadHeroSprite(undefined)).toBeNull();
    expect(created).toHaveLength(0);
  });
});

describe('artes reduzidas pelo wsrv.nl', () => {
  const art = `${SPRITES_BASE}/pokemon/other/official-artwork/25.png`;

  it('reduz PNG e volta à original; GIF e SVG ficam como estão', () => {
    const resized = resizedImageUrl(art, 192);
    expect(resized).toMatch(/^https:\/\/wsrv\.nl\/\?url=cdn\.jsdelivr\.net\/.+&w=192&we&output=webp$/);
    expect(originalImageUrl(resized)).toBe(art);
    expect(resizedImageUrl(`${SPRITES_BASE}/pokemon/other/showdown/25.gif`, 192)).toMatch(/\.gif$/);
    expect(isPixelSprite(resized)).toBe(false);
  });

  it('a original e a do GitHub ficam de reserva', () => {
    const [resized, original, raw] = resizedSources(art, 192);
    expect(resized).toMatch(/^https:\/\/wsrv\.nl\//);
    expect(original).toBe(art);
    expect(raw).toMatch(/^https:\/\/raw\.githubusercontent\.com\//);
  });

  it('a ficha pede a arte oficial reduzida primeiro', () => {
    const [first, second] = heroSpriteSources({ id: 25 }, { style: 'static' });
    expect(originalImageUrl(first)).toBe(art);
    expect(second).toBe(art);
  });
});

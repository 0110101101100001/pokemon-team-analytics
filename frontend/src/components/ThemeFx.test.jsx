// ThemeFx sem DOM (o projeto não tem jsdom, e o brief não deixa trazer dependência): o que cada tema monta sai de
// fxParts, renderizado com react-dom/server. A troca de tema no DOM real é conferida por scripts/theme-fx-check.mjs.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { THEME_IDS, THEMES, fxFor } from '../theme/themes';
import { fxParts, isLiteDevice, seeded, sunLevel } from './ThemeFx';

const SPECIAL = [
  'wailord', 'zoroark', 'chandelure', 'serperior', 'pikachu', 'heracross', 'maushold', 'delibird', 'scorbunny', 'alcremie',
  'trevenant-shiny', 'nickit', 'mr-rime', 'eevee',
];
const fxCss = readFileSync(fileURLToPath(new URL('../theme/theme-fx.css', import.meta.url)), 'utf8');

const markup = (fx, options) => {
  const { inside, edge, page } = fxParts(fx, options);
  return renderToStaticMarkup(<>{inside}{edge}{page}</>);
};
// Elementos com a classe exata (fx-flake não conta fx-flake-fall).
const count = (html, className) => [...html.matchAll(/class="([^"]*)"/g)].filter((match) => match[1].split(/\s+/).includes(className)).length;

describe('ThemeFx', () => {
  it('só os quatorze especiais têm decoração; os outros 8 não montam nada', () => {
    expect(THEME_IDS.filter((id) => fxFor(id))).toEqual(SPECIAL);
    expect(fxFor('smeargle')).toBeNull();
    expect(fxFor('id-que-nao-existe')).toBeNull();
  });

  it.each(THEMES.filter((theme) => theme.fx).map((theme) => [theme.id, theme.fx]))('%s (%s) monta alguma coisa', (id, fx) => {
    const { inside, edge, page } = fxParts(fx, { width: 1280, reduced: false });
    expect(inside.length + edge.length + (page ? 1 : 0)).toBeGreaterThan(0);
  });

  it('natal: 14 flocos no header e 28 na página; no celular, a metade', () => {
    const desktop = markup('natal', { width: 1280, reduced: false });
    expect(count(desktop, 'fx-flake')).toBe(14 + 28);
    const phone = markup('natal', { width: 412, reduced: false });
    expect(count(phone, 'fx-flake')).toBe(7 + 14);
  });

  it('natal: uma lâmpada por caída inteira de 64px, nunca além da janela', () => {
    expect(count(markup('natal', { width: 1280, reduced: false }), 'fx-bulb')).toBe(20);
    expect(count(markup('natal', { width: 412, reduced: false }), 'fx-bulb')).toBe(6);
  });

  it('páscoa: 5 ovos; no celular, 3', () => {
    expect(count(markup('pascoa', { width: 1280, reduced: false }), 'fx-egg')).toBe(5);
    expect(count(markup('pascoa', { width: 412, reduced: false }), 'fx-egg')).toBe(3);
  });

  it('junina: 4 bandeirinhas por caída inteira de 120px, 8 confetes no header e 20 na página; no celular, a metade', () => {
    const desktop = markup('junina', { width: 1280, reduced: false });
    expect(count(desktop, 'fx-flag')).toBe(10 * 4);
    expect(count(desktop, 'fx-confetti')).toBe(8 + 20);
    expect(count(desktop, 'fx-bonfire')).toBe(1);
    const phone = markup('junina', { width: 412, reduced: false });
    expect(count(phone, 'fx-flag')).toBe(3 * 4);
    expect(count(phone, 'fx-confetti')).toBe(4 + 10);
  });

  it('halloween: 10 folhas no header e 18 na página, 3 raízes, 2 pares de olhos e 3 fogos-fátuos; no celular, a metade', () => {
    const desktop = markup('halloween', { width: 1280, reduced: false });
    expect(count(desktop, 'fx-leaf')).toBe(10 + 18);
    expect(count(desktop, 'fx-root-hang')).toBe(3);
    expect(count(desktop, 'fx-eye')).toBe(4);
    expect(count(desktop, 'fx-wisp')).toBe(3);
    const phone = markup('halloween', { width: 412, reduced: false });
    expect(count(phone, 'fx-leaf')).toBe(5 + 9);
    expect(count(phone, 'fx-root-hang')).toBe(1);
    expect(count(phone, 'fx-eye')).toBe(2);
    expect(count(phone, 'fx-wisp')).toBe(0);
  });

  it('halloween: fogos-fátuos só de 1024px para cima', () => {
    expect(count(markup('halloween', { width: 1023, reduced: false }), 'fx-wisp')).toBe(0);
    expect(count(markup('halloween', { width: 1024, reduced: false }), 'fx-wisp')).toBe(3);
  });

  it('movimento reduzido: sem confete nem folhas; bandeirinhas, fogueira, raízes, olhos e fogos-fátuos ficam parados', () => {
    const junina = markup('junina', { width: 1280, reduced: true });
    expect(count(junina, 'fx-confetti')).toBe(0);
    expect(count(junina, 'fx-flag')).toBe(40);
    expect(count(junina, 'fx-bonfire')).toBe(1);
    const halloween = markup('halloween', { width: 1280, reduced: true });
    expect(count(halloween, 'fx-leaf')).toBe(0);
    expect(count(halloween, 'fx-root-hang')).toBe(3);
    expect(count(halloween, 'fx-eye')).toBe(4);
  });

  it('movimento reduzido: sem neve; luzes e ovos ficam (parados pelo CSS)', () => {
    const natal = markup('natal', { width: 1280, reduced: true });
    expect(count(natal, 'fx-flake')).toBe(0);
    expect(count(natal, 'fx-bulb')).toBeGreaterThan(0);
    expect(count(markup('pascoa', { width: 1280, reduced: true }), 'fx-egg')).toBe(5);
  });

  it('movimento reduzido: o CSS desliga toda animação na raiz marcada e na media query do sistema', () => {
    expect(fxCss).toMatch(/\.fx-root\[data-reduced\] \*,[\s\S]*?animation: none !important/);
    expect(fxCss).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?animation: none !important/);
    // Só transform (e translate/rotate, que também rodam no compositor) e opacity nos keyframes: nada que rode na
    // thread principal a cada quadro.
    const keyframes = [...fxCss.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)].map((match) => match[1]);
    for (const body of keyframes) {
      const properties = [...body.matchAll(/([a-z-]+):/g)].map((match) => match[1]);
      properties.forEach((property) => expect(['transform', 'translate', 'rotate', 'opacity']).toContain(property));
    }
  });

  it('verão: mar de 2 camadas, 1 cauda, 2 gaivotas e o sol de 12 raios; gaivotas só de 1024px para cima', () => {
    const desktop = markup('verao', { width: 1280, reduced: false });
    expect(count(desktop, 'fx-wave')).toBe(2);
    expect(count(desktop, 'fx-tail')).toBe(1);
    expect(count(desktop, 'fx-drop')).toBe(3);
    expect(count(desktop, 'fx-gull')).toBe(2);
    expect(count(desktop, 'fx-sun')).toBe(1);
    expect(desktop.match(/<rect /g)).toHaveLength(12);
    expect(count(markup('verao', { width: 900, reduced: false }), 'fx-gull')).toBe(0);
  });

  it('verão com movimento reduzido: sem cauda nem gaivotas; mar e sol ficam parados', () => {
    const html = markup('verao', { width: 1280, reduced: true });
    expect(count(html, 'fx-tail') + count(html, 'fx-gull')).toBe(0);
    expect(count(html, 'fx-wave')).toBe(2);
    expect(count(html, 'fx-sun')).toBe(1);
  });

  it('primavera: 5 flores na borda e pétalas (10 no header, 18 na página); no celular, 3 flores e a metade das pétalas', () => {
    const desktop = markup('primavera', { width: 1280, reduced: false });
    expect(count(desktop, 'fx-flower')).toBe(5);
    expect(count(desktop, 'fx-petal')).toBe(10 + 18);
    const phone = markup('primavera', { width: 412, reduced: false });
    expect(count(phone, 'fx-flower')).toBe(3);
    expect(count(phone, 'fx-petal')).toBe(5 + 9);
    const reduced = markup('primavera', { width: 1280, reduced: true });
    expect(count(reduced, 'fx-petal')).toBe(0);
    expect(count(reduced, 'fx-flower')).toBe(5);
  });

  it('ilusão: só a neblina (2 manchas); a troca dos sprites e o tremor da logo são CSS sobre o <html> marcado', () => {
    const { inside, edge } = fxParts('ilusao', { width: 1280, reduced: false });
    expect(inside.length + edge.length).toBe(0);
    expect(count(markup('ilusao', { width: 1280, reduced: false }), 'fx-fog')).toBe(2);
    expect(fxCss).toMatch(/@media \(hover: hover\) and \(pointer: fine\)/);
    expect(fxCss).toContain('sprites/pokemon/571.png');
  });

  it('aniversário: 6 luzes no header, 18 na página (4 delas lumimoscas) e 12 grãos de poeira, sem velas; no celular, a metade', () => {
    const desktop = markup('aniversario', { width: 1280, reduced: false });
    expect(count(desktop, 'fx-candle')).toBe(0);
    expect(count(desktop, 'fx-mote')).toBe(6 + 18);
    expect(count(desktop, 'fx-lumafly')).toBe(4);
    expect(count(desktop, 'fx-dust')).toBe(12);
    // Orçamento: um elemento por grão.
    expect(6 + 18 + 12).toBeLessThanOrEqual(46);
    const phone = markup('aniversario', { width: 412, reduced: false });
    expect(count(phone, 'fx-mote')).toBe(3 + 9);
    expect(count(phone, 'fx-dust')).toBe(6);
    const reduced = markup('aniversario', { width: 1280, reduced: true });
    expect(count(reduced, 'fx-mote') + count(reduced, 'fx-dust')).toBe(0);
  });

  it('namorados: 8 corações no header, 16 na página e o ratinho (≥1024px); no celular, a metade e sem ratinho', () => {
    const desktop = markup('namorados', { width: 1280, reduced: false });
    expect(count(desktop, 'fx-heart')).toBe(8 + 16);
    expect(count(desktop, 'fx-mouse-run')).toBe(1);
    // Orçamento: um elemento por coração, mais o ratinho (camada e passinhos).
    expect(8 + 16 + 2).toBeLessThanOrEqual(30);
    expect(count(markup('namorados', { width: 800, reduced: false }), 'fx-mouse-run')).toBe(0);
    const phone = markup('namorados', { width: 412, reduced: false });
    expect(count(phone, 'fx-heart')).toBe(4 + 8);
    expect(count(phone, 'fx-mouse-run')).toBe(0);
    const reduced = markup('namorados', { width: 1280, reduced: true });
    expect(count(reduced, 'fx-heart') + count(reduced, 'fx-mouse-run')).toBe(0);
  });

  it('petrova: a linha com sol, planeta e nave, 8 astrófagos na linha e 10 na página, a cauda e o filtro infravermelho', () => {
    const desktop = markup('petrova', { width: 1280, reduced: false });
    ['fx-petrova-line', 'fx-petrova-sun', 'fx-petrova-planet', 'fx-petrova-ship', 'fx-fox-tail'].forEach((name) => (
      expect(count(desktop, name), name).toBe(1)
    ));
    expect(count(desktop, 'fx-petrova-dot')).toBe(8);
    expect(count(desktop, 'fx-astrophage')).toBe(10);
    // Orçamento: os 18 pontinhos, a nave e a cauda.
    expect(8 + 10 + 2).toBeLessThanOrEqual(24);
    expect(desktop).toContain('id="infravermelho"');
    expect(fxCss).toContain("filter: url('#infravermelho')");
    const phone = markup('petrova', { width: 412, reduced: false });
    expect(count(phone, 'fx-petrova-dot')).toBe(4);
    expect(count(phone, 'fx-astrophage')).toBe(5);
    // Abaixo de 1024px a linha fica embaixo dos filtros, e a cauda sairia atrás deles.
    expect(count(phone, 'fx-fox-tail') + count(markup('petrova', { width: 820, reduced: false }), 'fx-fox-tail')).toBe(0);
    const reduced = markup('petrova', { width: 1280, reduced: true });
    expect(count(reduced, 'fx-petrova-line')).toBe(1);
    expect(count(reduced, 'fx-petrova-dot') + count(reduced, 'fx-astrophage') + count(reduced, 'fx-fox-tail')).toBe(0);
  });

  it('petrova, subsolo e cafe: a classe da faixa não é a que a raiz recebe (fx-<fx>), que tem a altura do header', () => {
    expect(fxCss).not.toMatch(/\.fx-(petrova|subsolo|cafe)\s*[,{]/);
  });

  it('noites: o canal com céu, sol e gradil, e o chapéu só onde ele não sai atrás dos filtros; nada solto na página', () => {
    const desktop = markup('noites', { width: 1280, reduced: false });
    ['fx-canal', 'fx-canal-sky', 'fx-canal-sun', 'fx-canal-rail', 'fx-hat-top', 'fx-hat-mustache'].forEach((name) => (
      expect(count(desktop, name), name).toBe(1)
    ));
    expect(fxParts('noites', { width: 1280, reduced: false }).page).toBeNull();
    [412, 820].forEach((width) => {
      const small = markup('noites', { width, reduced: false });
      expect(count(small, 'fx-canal-sun')).toBe(1);
      expect(count(small, 'fx-hat-top'), `${width}px`).toBe(0);
    });
    const reduced = markup('noites', { width: 1280, reduced: true });
    expect(count(reduced, 'fx-canal-sun')).toBe(1);
    expect(count(reduced, 'fx-hat-top')).toBe(0);
  });

  it('subsolo: tábuas, luz e olhos em qualquer largura, parados com movimento reduzido; nada solto na página', () => {
    [[1280, false], [820, false], [412, false], [1280, true]].forEach(([width, reduced]) => {
      const html = markup('subsolo', { width, reduced });
      ['fx-floor', 'fx-floor-planks', 'fx-floor-light', 'fx-floor-eyes'].forEach((name) => (
        expect(count(html, name), `${name} em ${width}px`).toBe(1)
      ));
      // A luz e os olhos andam juntos: cada um no seu trilho, com a mesma animação.
      expect(count(html, 'fx-floor-track')).toBe(2);
    });
    const { inside, page } = fxParts('subsolo', { width: 1280, reduced: false });
    expect(inside).toHaveLength(0);
    expect(page).toBeNull();
  });

  it('cafe: uma xícara por evolução da Eevee, com o vapor parando em cada uma', () => {
    const desktop = markup('cafe', { width: 1280, reduced: false });
    expect(count(desktop, 'fx-cup')).toBe(8);
    expect(count(desktop, 'fx-steam')).toBe(1);
    const stops = [...desktop.matchAll(/--cup-(\d):([\d.]+)%/g)].map((match) => Number(match[2]));
    expect(stops).toHaveLength(8);
    expect(stops).toEqual([...stops].sort((a, b) => a - b));
    const hop = fxCss.match(/@keyframes fx-steam-hop \{([\s\S]*?)\n\}/)[1];
    expect(hop.match(/var\(--cup-\d\)/g)).toEqual(stops.map((_, index) => `var(--cup-${index + 1})`));
    expect(fxParts('cafe', { width: 1280, reduced: false }).page).toBeNull();
  });

  it('cafe: as orelhas saem de uma xícara por vez, só com o menu na linha da logo e sem movimento reduzido', () => {
    const desktop = markup('cafe', { width: 1280, reduced: false });
    const delays = [...desktop.matchAll(/animation-delay:(\d+)s/g)].map((match) => Number(match[1])).sort((a, b) => a - b);
    expect(delays).toEqual([3, 9, 15, 21, 27, 33, 39, 45]);
    // Oito vezes de 6s: a volta da folha de estilo.
    expect(fxCss).toMatch(/animation: fx-cup-ears 48s/);
    expect(count(markup('cafe', { width: 1279, reduced: false }), 'fx-cup-ears')).toBe(0);
    const reduced = markup('cafe', { width: 1280, reduced: true });
    expect(count(reduced, 'fx-cup')).toBe(8);
    expect(count(reduced, 'fx-cup-ears')).toBe(0);
  });

  it('petrova: o sol enfraquece ao longo de março e fica cheio nos outros meses', () => {
    expect(sunLevel(new Date(2027, 2, 1))).toBe(1);
    expect(sunLevel(new Date(2027, 2, 16))).toBeCloseTo(0.75);
    expect(sunLevel(new Date(2027, 2, 31))).toBeCloseTo(0.5);
    expect(sunLevel(new Date(2027, 3, 1))).toBe(1);
  });

  it('gameboy: só o filtro gb4 de 4 tons; o resto é CSS sobre o <html> marcado', () => {
    const { inside, edge } = fxParts('gameboy', { width: 1280, reduced: false });
    expect(inside.length + edge.length).toBe(0);
    const html = markup('gameboy', { width: 1280, reduced: false });
    expect(html).toContain('id="gb4"');
    expect(html.match(/tableValues/g)).toHaveLength(3);
    expect(fxCss).toMatch(/html\[data-fx-gb\] img:is\(\[class\*='image-rendering:pixelated'\]/);
    expect(fxCss).toMatch(/animation: fx-gb-boot 900ms steps\(8\)/);
  });

  it('peça que cai é uma camada só (queda e balanço no mesmo elemento); a que gira, duas', () => {
    const natal = markup('natal', { width: 1280, reduced: false });
    expect(count(natal, 'fx-piece')).toBe(14 + 28);
    const junina = markup('junina', { width: 1280, reduced: false });
    expect(count(junina, 'fx-piece') + count(junina, 'fx-piece-spin')).toBe(2 * (8 + 20));
    // Pisca-pisca: 4 grupos, cada um com a camada das lâmpadas e a do brilho.
    expect(count(natal, 'fx-bulb-row') + count(natal, 'fx-glow-group')).toBe(8);
  });

  it('aparelho fraco: metade das partículas (e um quarto no celular)', () => {
    expect(count(markup('natal', { width: 1280, reduced: false, lite: true }), 'fx-flake')).toBe(7 + 14);
    expect(count(markup('primavera', { width: 412, reduced: false, lite: true }), 'fx-petal')).toBe(3 + 5);
    expect(count(markup('aniversario', { width: 1280, reduced: false, lite: true }), 'fx-dust')).toBe(6);
  });

  it('aparelho fraco: até 4 núcleos, até 4 GB ou economia de dados', () => {
    expect(isLiteDevice({ hardwareConcurrency: 8, deviceMemory: 8 })).toBe(false);
    expect(isLiteDevice({ hardwareConcurrency: 4 })).toBe(true);
    expect(isLiteDevice({ hardwareConcurrency: 8, deviceMemory: 4 })).toBe(true);
    expect(isLiteDevice({ hardwareConcurrency: 8, connection: { saveData: true } })).toBe(true);
    expect(isLiteDevice(null)).toBe(false);
  });

  it('a semente fixa gera as mesmas posições a cada montagem', () => {
    expect(markup('natal', { width: 1280, reduced: false })).toBe(markup('natal', { width: 1280, reduced: false }));
    const a = seeded(7);
    const b = seeded(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

describe('preferência "Efeitos do tema"', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  function stubStorage(initial = {}) {
    const data = new Map(Object.entries(initial));
    const localStorage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)) };
    vi.stubGlobal('window', { localStorage });
    return data;
  }

  it('começa ligada e grava "off" e "on" em smearglepedia-theme-fx', async () => {
    const data = stubStorage();
    const { getThemeFxEnabled, setThemeFxEnabled, THEME_FX_STORAGE_KEY } = await import('../theme/themeFxPreference');
    expect(THEME_FX_STORAGE_KEY).toBe('smearglepedia-theme-fx');
    expect(getThemeFxEnabled()).toBe(true);
    setThemeFxEnabled(false);
    expect(data.get('smearglepedia-theme-fx')).toBe('off');
    expect(getThemeFxEnabled()).toBe(false);
    setThemeFxEnabled(true);
    expect(data.get('smearglepedia-theme-fx')).toBe('on');
  });

  it('lê o "off" guardado ao carregar', async () => {
    stubStorage({ 'smearglepedia-theme-fx': 'off' });
    const { getThemeFxEnabled } = await import('../theme/themeFxPreference');
    expect(getThemeFxEnabled()).toBe(false);
  });
});

// Leitura dos tokens de cor (themes.css e o :root de index.css) e contraste WCAG 2.1, para os testes de contraste.
// Só os testes importam este arquivo (usa node:fs).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '');
export const css = stripComments(readFileSync(fileURLToPath(new URL('./themes.css', import.meta.url)), 'utf8'));
export const html = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
// Cores de tipo e apelidos (paint-*, ochre-deep…) moram no :root de index.css, iguais em todos os temas.
const indexCss = stripComments(readFileSync(fileURLToPath(new URL('../index.css', import.meta.url)), 'utf8'));
// Cores de tipo por tema fora de themes.css (os três especiais), com seletor de aspas duplas.
export const typeColorsCss = stripComments(readFileSync(fileURLToPath(new URL('../styles/type-colors.css', import.meta.url)), 'utf8'));

/** Tokens do bloco [data-theme="id"] de type-colors.css, ou {} se o tema não tem um. */
export function typeColorsOf(id) {
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = typeColorsCss.match(new RegExp(`\\[data-theme="${escaped}"\\]\\s*\\{([^}]*)\\}`));
  return match ? declarations(match[1]) : {};
}

function declarations(body) {
  const tokens = {};
  for (const [, name, value] of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) tokens[name] = value.trim();
  return tokens;
}

export function block(selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
  return match ? declarations(match[1]) : null;
}

const derived = block('[data-theme] ');
// O primeiro bloco do :root em index.css (`:root, [data-theme] { ... }`), onde moram as cores de tipo.
const rootIndex = declarations(indexCss.match(/:root,?[^{]*\{([^}]*)\}/)[1]);
// Um tema pode prender derivados em um bloco `[data-theme='id'][data-theme]`, depois dos derivados (o Pikachu).
export const paletteOf = (id) => ({
  ...rootIndex,
  ...derived,
  ...block(`[data-theme='${id}']`),
  ...block(`[data-theme='${id}'][data-theme]`),
  ...typeColorsOf(id),
});

const hexToRgb = (hex) => {
  const value = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16));
};

// Resolve um token até virar [r, g, b, a]: hex, var(--x) ou color-mix(in srgb, A P%, B).
export function resolve(value, palette, depth = 0) {
  if (depth > 12) throw new Error(`Referência circular em ${value}`);
  const text = value.trim();
  if (text === 'transparent') return [0, 0, 0, 0];
  if (/^#[0-9a-f]{6}$/i.test(text)) return [...hexToRgb(text), 1];
  // var(--x, reserva): vale a variável se o tema a define (e não como `initial`); senão, a reserva.
  const withFallback = text.match(/^var\(--([\w-]+),\s*(.+)\)$/);
  if (withFallback) {
    const own = palette[withFallback[1]];
    return resolve(own && own !== 'initial' ? own : withFallback[2], palette, depth + 1);
  }
  const variable = text.match(/^var\(--([\w-]+)\)$/);
  if (variable) {
    const next = palette[variable[1]];
    if (next === undefined) throw new Error(`Token --${variable[1]} não definido`);
    return resolve(next, palette, depth + 1);
  }
  const mix = text.match(/^color-mix\(in srgb,\s*(.+?)\s+(var\(--[\w-]+\)|[\d.]+%),\s*(.+)\)$/);
  if (mix) {
    const amount = mix[2].endsWith('%') ? mix[2] : resolveRaw(mix[2], palette);
    const p = parseFloat(amount) / 100;
    const a = resolve(mix[1], palette, depth + 1);
    const b = resolve(mix[3], palette, depth + 1);
    // Mistura em srgb com alfa pré-multiplicado, como o navegador faz.
    const alpha = a[3] * p + b[3] * (1 - p);
    const channel = (i) => (alpha === 0 ? 0 : (a[i] * a[3] * p + b[i] * b[3] * (1 - p)) / alpha);
    return [channel(0), channel(1), channel(2), alpha];
  }
  throw new Error(`Valor não suportado no teste: ${text}`);
}

function resolveRaw(value, palette) {
  const variable = value.match(/^var\(--([\w-]+)\)$/);
  return variable ? resolveRaw(palette[variable[1]], palette) : value;
}

const luminance = ([r, g, b]) => {
  const linear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
};

export function contrast(foreground, background) {
  const [l1, l2] = [luminance(foreground), luminance(background)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}


/** Cor `top` (com alfa) composta sobre `bottom` opaca, como o navegador pinta. */
export function over(top, bottom) {
  const a = top[3];
  return [0, 1, 2].map((i) => top[i] * a + bottom[i] * (1 - a)).concat(1);
}

/** Razão de contraste entre dois valores CSS (token, var() ou color-mix), compondo o primeiro sobre o segundo. */
export function ratioOf(foreground, background, palette) {
  const bg = resolve(background, palette);
  return contrast(over(resolve(foreground, palette), bg), bg);
}

import { TYPE_ICON_PATHS } from '../types/typeIconPaths';
import { TYPE_NAMES } from '../../data/typeChart';
import { itemSpriteUrl } from '../../services/api';
import { originalImageUrl, spriteRawUrl } from '../../services/sprites';
import { opaqueBounds } from '../../utils/heightScale';
import {
  ALL_ROW, BOARD_CATEGORIES, BOARD_COLUMNS, BOARD_GENERATIONS, ROMAN, TEAM_SIZE, boardSpriteScale, boardSpriteSources, cellKey, isShinySlot,
} from '../../utils/favoritesBoard';

// Medidas da imagem em px (o canvas sai em 2×, para ficar nítido em tela de alta densidade).
const CELL = 64;
const SPRITE_BOX = 56;
const PAD = 32;
const TITLE_H = 76;
const TILE = 72;
const TILE_GAP = 14;
const LABEL_H = 38;
const FOOTER_H = 44;
const PIXEL_RATIO = 2;
const CATEGORIES_PER_ROW = 11;

const SERIF = '"Playfair Display", Georgia, serif';
const READING = '"Newsreader", Georgia, serif';

// "color(srgb r g b / a)" (o que o navegador devolve de um color-mix) em rgba(), que o canvas sempre aceita.
function canvasColor(value) {
  const match = value.match(/^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.e-]+))?\)$/);
  if (!match) return value;
  const [r, g, b] = match.slice(1, 4).map((channel) => Math.round(Number(channel) * 255));
  return `rgba(${r}, ${g}, ${b}, ${match[4] ?? 1})`;
}

/**
 * As cores do tema ativo, resolvidas pelo navegador: um elemento de teste recebe a cor (um token ou um color-mix) e
 * devolve o valor final. Os tokens derivados são color-mix, que o canvas não lê direto de uma variável.
 */
function themeColors() {
  const probe = document.createElement('span');
  probe.style.display = 'none';
  document.body.append(probe);
  const resolve = (expression, fallback) => {
    probe.style.color = '';
    probe.style.color = expression;
    return probe.style.color ? canvasColor(getComputedStyle(probe).color) : fallback;
  };
  // As cores de tipo ficam lidas antes de o elemento de teste sair da página.
  const typeColors = new Map(TYPE_NAMES.flatMap((type) => [`--type-${type}`, `--type-${type}-text`])
    .map((name) => [name, resolve(`var(${name})`, null)]));
  const read = (name, fallback) => typeColors.get(name) ?? resolve(`var(${name})`, fallback);
  const colors = {
    read: (name, fallback) => typeColors.get(name) ?? fallback,
    page: read('--page', '#F7F3EE'),
    paper: read('--paper', '#F2EAD9'),
    paper2: read('--paper-2', '#E9DFCB'),
    ink: read('--ink', '#1C1A17'),
    inkSoft: read('--ink-soft', '#4A463E'),
    // O fundo do site (body em index.css): as aguadas e a retícula de pontos.
    washTop: resolve('color-mix(in srgb, var(--secondary) 8%, transparent)', 'transparent'),
    washBottom: resolve('color-mix(in srgb, var(--section-wash) var(--wash-strong), transparent)', 'transparent'),
    washCorner: resolve('color-mix(in srgb, var(--section-wash) var(--wash-soft), transparent)', 'transparent'),
    dot: read('--dot', 'transparent'),
    dotSoft: resolve('color-mix(in srgb, var(--dot) 55%, transparent)', 'transparent'),
  };
  probe.remove();
  return colors;
}

// Aguada elíptica do fundo: some até 70% do raio (rx, ry), como o radial-gradient do site.
function drawWash(context, color, { cx, cy, rx, ry }, width, height) {
  context.save();
  context.translate(cx, cy);
  context.scale(rx, ry);
  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, color);
  gradient.addColorStop(0.7, 'rgba(0, 0, 0, 0)');
  context.fillStyle = gradient;
  context.fillRect(-cx / rx, -cy / ry, width / rx, height / ry);
  context.restore();
}

/** O papel do site: a cor do tema, as aguadas da seção e a retícula em duas grades deslocadas. */
function drawPage(context, colors, width, height) {
  context.fillStyle = colors.page;
  context.fillRect(0, 0, width, height);
  drawWash(context, colors.washTop, { cx: 0, cy: 0, rx: width * 0.6, ry: height * 0.4 }, width, height);
  drawWash(context, colors.washBottom, { cx: width, cy: height, rx: width * 0.5, ry: height * 0.35 }, width, height);
  drawWash(context, colors.washCorner, { cx: width * 0.85, cy: height * 0.08, rx: width * 0.35, ry: height * 0.25 }, width, height);
  for (const [color, offset] of [[colors.dot, 0], [colors.dotSoft, 5.5]]) {
    const dots = new Path2D();
    for (let y = offset + 5.5; y < height; y += 11) {
      for (let x = offset + 5.5; x < width; x += 11) {
        dots.moveTo(x + 1.5, y);
        dots.arc(x, y, 1.5, 0, Math.PI * 2);
      }
    }
    context.fillStyle = color;
    context.fill(dots);
  }
}

function loadImage(src) {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

/** A imagem; se falhar, a original (quando veio reduzida pelo wsrv.nl) e a do GitHub (ver spriteRawUrl). */
async function loadSprite(src) {
  const original = originalImageUrl(src);
  for (const attempt of new Set([src, original, spriteRawUrl(original)].filter(Boolean))) {
    const image = await loadImage(attempt);
    if (image) return image;
  }
  return null;
}

function cropOf(image) {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    return opaqueBounds(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
  } catch {
    return null;
  }
}

/** Desenha a imagem recortada nos pixels opacos, centrada na caixa (escala de boardSpriteScale). */
function drawFitted(context, image, x, y, box, pixel = true) {
  const crop = cropOf(image) ?? { x: 0, y: 0, w: image.naturalWidth, h: image.naturalHeight };
  const scale = boardSpriteScale(crop, box, pixel);
  context.imageSmoothingEnabled = !pixel || scale < 1;
  context.imageSmoothingQuality = 'high';
  const w = crop.w * scale;
  const h = crop.h * scale;
  context.drawImage(image, crop.x, crop.y, crop.w, crop.h, Math.round(x + (box - w) / 2), Math.round(y + (box - h) / 2), w, h);
}

function drawTypeIcon(context, type, x, y, size, color) {
  const paths = TYPE_ICON_PATHS[type];
  if (!paths) return;
  context.save();
  context.translate(x, y);
  context.scale(size / 512, size / 512);
  context.fillStyle = color;
  for (const d of paths) context.fill(new Path2D(d), 'evenodd');
  context.restore();
}

function wrapLines(context, text, width) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && context.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * O quadro de favoritos como PNG (Blob). `board` é o estado salvo; `entryByName` acha o id de cada Pokémon. Usa as
 * cores do tema ativo e as fontes do site; sprites que não carregarem ficam de fora, sem travar a imagem.
 */
export async function renderBoardImage(board, entryByName) {
  const colors = themeColors();
  await Promise.all([document.fonts.load(`900 28px ${SERIF}`), document.fonts.load(`600 14px ${READING}`)]).catch(() => {});

  const columns = BOARD_COLUMNS.length;
  const gridW = CELL * (columns + 1);
  const gridH = CELL * (BOARD_GENERATIONS.length + 2);
  const width = gridW + PAD * 2;
  const categoryRows = Math.ceil(BOARD_CATEGORIES.length / CATEGORIES_PER_ROW);
  const lowerH = categoryRows * (LABEL_H + TILE + TILE_GAP);
  const height = PAD + TITLE_H + gridH + PAD + lowerH + FOOTER_H;

  const canvas = document.createElement('canvas');
  canvas.width = width * PIXEL_RATIO;
  canvas.height = height * PIXEL_RATIO;
  const context = canvas.getContext('2d');
  context.scale(PIXEL_RATIO, PIXEL_RATIO);

  drawPage(context, colors, width, height);

  context.fillStyle = colors.ink;
  context.textBaseline = 'alphabetic';
  context.font = `900 34px ${SERIF}`;
  context.fillText(board.title || 'Meus favoritos', PAD, PAD + 40);

  // Cada Pokémon no estilo do quadro, na ordem de boardSpriteSources (HOME → pixel art; shiny → normal).
  const spriteOf = async (name, shiny) => {
    const entry = name && entryByName.get(name);
    if (!entry) return null;
    for (const source of boardSpriteSources(entry.id, board.style, shiny)) {
      const image = await loadSprite(source.src);
      if (image) return { image, pixel: source.pixel };
    }
    return null;
  };
  const drawSprite = (name, target, x, y, box) =>
    jobs.push(spriteOf(name, isShinySlot(board, target)).then((sprite) => sprite && drawFitted(context, sprite.image, x, y, box, sprite.pixel)));
  const jobs = [];

  // Quadro: cabeçalho de colunas, linhas das gerações e a linha "Todos".
  const top = PAD + TITLE_H;
  context.font = `600 13px ${READING}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  BOARD_COLUMNS.forEach((column, index) => {
    const x = PAD + CELL * (index + 1);
    if (column.type) {
      context.fillStyle = colors.read(`--type-${column.type}`, colors.paper2);
      context.fillRect(x, top, CELL, CELL);
      drawTypeIcon(context, column.type, x + 16, top + 16, 32, colors.read(`--type-${column.type}-text`, colors.ink));
    } else {
      context.fillStyle = colors.paper2;
      context.fillRect(x, top, CELL, CELL);
      context.fillStyle = colors.ink;
      context.fillText(column.label, x + CELL / 2, top + CELL / 2);
    }
  });

  const rows = [...BOARD_GENERATIONS, ALL_ROW];
  rows.forEach((row, rowIndex) => {
    const y = top + CELL * (rowIndex + 1);
    context.fillStyle = colors.paper2;
    context.fillRect(PAD, y, CELL, CELL);
    context.fillStyle = colors.ink;
    context.font = row === ALL_ROW ? `600 14px ${READING}` : `900 22px ${SERIF}`;
    context.fillText(row === ALL_ROW ? 'Todos' : ROMAN[row - 1], PAD + CELL / 2, y + CELL / 2 + 1);
    BOARD_COLUMNS.forEach((column, index) => {
      const x = PAD + CELL * (index + 1);
      context.fillStyle = colors.paper;
      context.fillRect(x, y, CELL, CELL);
      context.globalAlpha = row === ALL_ROW ? 0.6 : 0.38;
      context.fillStyle = column.type ? colors.read(`--type-${column.type}`, colors.paper2) : colors.paper2;
      context.fillRect(x, y, CELL, CELL);
      context.globalAlpha = 1;
      const name = board.cells[cellKey(row, column.id)];
      if (name) drawSprite(name, { kind: 'cell', row, column: column.id }, x + 4, y + 4, SPRITE_BOX);
    });
  });

  // Linhas de tinta: grade fina e contorno mais grosso, com a linha "Todos" separada.
  context.strokeStyle = colors.ink;
  context.globalAlpha = 0.25;
  context.lineWidth = 1;
  for (let column = 1; column <= columns; column += 1) {
    context.beginPath();
    context.moveTo(PAD + CELL * column + 0.5, top);
    context.lineTo(PAD + CELL * column + 0.5, top + gridH);
    context.stroke();
  }
  for (let row = 1; row < rows.length + 1; row += 1) {
    context.beginPath();
    context.moveTo(PAD, top + CELL * row + 0.5);
    context.lineTo(PAD + gridW, top + CELL * row + 0.5);
    context.stroke();
  }
  context.globalAlpha = 1;
  context.lineWidth = 2;
  context.strokeRect(PAD, top, gridW, gridH);
  context.beginPath();
  context.moveTo(PAD, top + CELL * rows.length);
  context.lineTo(PAD + gridW, top + CELL * rows.length);
  context.stroke();

  // Parte de baixo: o time em 3 × 2 à esquerda e as categorias em linhas.
  const lowerTop = top + gridH + PAD;
  const teamW = TILE * 3;
  context.font = `600 15px ${READING}`;
  context.fillStyle = colors.ink;
  context.textBaseline = 'alphabetic';
  context.fillText('Time', PAD + teamW / 2, lowerTop + LABEL_H - 8);
  for (let slot = 0; slot < TEAM_SIZE; slot += 1) {
    const x = PAD + TILE * (slot % 3);
    const y = lowerTop + LABEL_H + TILE * Math.floor(slot / 3);
    context.fillStyle = colors.paper;
    context.fillRect(x, y, TILE, TILE);
    const name = board.team[slot];
    if (name) drawSprite(name, { kind: 'team', slot }, x + 6, y + 6, TILE - 12);
  }
  context.lineWidth = 1.5;
  context.strokeRect(PAD, lowerTop + LABEL_H, teamW, TILE * 2);

  const categoriesLeft = PAD + teamW + PAD * 1.5;
  const step = (PAD + gridW - categoriesLeft - TILE) / (CATEGORIES_PER_ROW - 1);
  context.font = `600 13px ${READING}`;
  BOARD_CATEGORIES.forEach((category, index) => {
    const x = categoriesLeft + step * (index % CATEGORIES_PER_ROW);
    const y = lowerTop + Math.floor(index / CATEGORIES_PER_ROW) * (LABEL_H + TILE + TILE_GAP);
    const lines = wrapLines(context, category.label, step - 4);
    context.fillStyle = colors.ink;
    lines.forEach((line, lineIndex) => context.fillText(line, x + TILE / 2, y + LABEL_H - 8 - (lines.length - 1 - lineIndex) * 15));
    const tileY = y + LABEL_H;
    const value = board.categories[category.id];
    if (category.kind === 'type' && value) {
      context.fillStyle = colors.read(`--type-${value}`, colors.paper2);
      context.fillRect(x, tileY, TILE, TILE);
      drawTypeIcon(context, value, x + 16, tileY + 16, TILE - 32, colors.read(`--type-${value}-text`, colors.ink));
    } else {
      context.fillStyle = colors.paper;
      context.fillRect(x, tileY, TILE, TILE);
      if (category.kind === 'ball' && value) {
        jobs.push(loadSprite(itemSpriteUrl(value)).then((image) => image && drawFitted(context, image, x + 8, tileY + 8, TILE - 16)));
      } else if (value) {
        drawSprite(value, { kind: 'category', id: category.id }, x + 6, tileY + 6, TILE - 12);
      }
    }
    context.strokeStyle = colors.ink;
    context.strokeRect(x, tileY, TILE, TILE);
  });

  context.textAlign = 'right';
  context.font = `14px ${READING}`;
  context.fillStyle = colors.inkSoft;
  context.fillText('Feito na Smearglepedia · smearglepediaa.netlify.app/#/quadro', width - PAD, height - 18);

  await Promise.all(jobs);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('canvas vazio'))), 'image/png'));
}

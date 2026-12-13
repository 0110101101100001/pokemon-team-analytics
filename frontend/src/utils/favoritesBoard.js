import { TYPE_NAMES } from '../data/typeChart';
import megas from '../data/megas.json';
import ITEMS from '../data/items.json';
import { gridSpriteUrl, thumbnailSpriteUrl } from '../services/api';
import { SPRITES_BASE, resizedImageUrl } from '../services/sprites';

export const BOARD_GENERATIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
// Linha de baixo do quadro: o favorito de cada coluna entre todas as gerações.
export const ALL_ROW = 'all';

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, index) => from + index);

// Iniciais de cada geração (as três linhas evolutivas), mais Pikachu e Eevee, os parceiros de Yellow e de Let's Go.
const STARTERS = new Set([
  ...range(1, 9), 25, 133, ...range(152, 160), ...range(252, 260), ...range(387, 395), ...range(495, 503),
  ...range(650, 658), ...range(722, 730), ...range(810, 818), ...range(906, 914),
]);

const LAST_OF_GENERATION = [151, 251, 386, 493, 649, 721, 809, 905, 1025];
export const generationOfNumber = (number) => LAST_OF_GENERATION.findIndex((last) => number <= last) + 1;

const isLegend = (entry) => entry.rarity === 'legendary' || entry.rarity === 'mythical';

/**
 * O quadro aceita espécies, formas regionais e formas alternativas (Zygarde Completo, Greninja Ash, Zacian Coroado),
 * sem as variantes que não são outro Pokémon (Eevee parceiro, Basculin azul, Gimmighoul andarilho: NOT_ANOTHER_POKEMON).
 * Megas e Gigantamax entram na coluna Forma alt. e nas categorias delas; Megas de lendários, também em Lendário.
 */
const isPlain = (entry) => !entry.isMega && !entry.isGmax && !entry.isCosplay && !entry.pattern;

/**
 * Colunas do quadro: os 18 tipos, depois Inicial, Forma alt. (só gimmicks, Mega, Primal e Gigantamax, e formas
 * regionais), Lendário e o favorito da geração. `accepts(entry)` diz quem pode ocupar a coluna; a linha exige a
 * geração da entrada: a da região nas formas regionais, a de lançamento nas outras formas (Zygarde Completo na VII).
 * Megas e Gigantamax valem na geração do Pokémon base e na em que surgiram (Mega Zygarde na VI e na IX; Gigantamax na
 * VIII). A coluna Geração e a linha Todos não têm regra própria: escolhem entre o que já está na linha ou na coluna.
 */
export const BOARD_COLUMNS = [
  ...TYPE_NAMES.map((type) => ({ id: type, type, accepts: (entry) => isPlain(entry) && entry.types.includes(type) })),
  { id: 'starter', label: 'Inicial', accepts: (entry) => isPlain(entry) && STARTERS.has(entry.number) },
  {
    id: 'form',
    label: 'Forma alt.',
    title: 'Forma alternativa',
    accepts: (entry) => entry.isMega || entry.isGmax || Boolean(entry.region),
  },
  { id: 'legend', label: 'Lendário', accepts: (entry) => !entry.isGmax && isLegend(entry) },
  { id: 'generation', label: 'Geração', accepts: isPlain },
];

const GENERATION_COLUMN = 'generation';

// Os Pokémon com esses nomes, na ordem dada e sem repetir.
function chosenEntries(pool, names) {
  const byName = new Map(pool.map((entry) => [entry.name, entry]));
  return [...new Set(names)].map((name) => byName.get(name)).filter(Boolean);
}

/**
 * Quem pode ocupar uma célula do quadro (linha = geração ou ALL_ROW). A coluna Geração escolhe entre os Pokémon
 * já postos na mesma linha, e a linha Todos entre os postos na mesma coluna (`cells`: as células do quadro).
 */
export function cellCandidates(pool, row, columnId, cells = {}) {
  const column = BOARD_COLUMNS.find((candidate) => candidate.id === columnId);
  if (!column) return [];
  if (row === ALL_ROW && columnId === GENERATION_COLUMN) {
    // O canto: qualquer Pokémon da linha Todos ou da coluna Geração.
    return chosenEntries(pool, [
      ...BOARD_COLUMNS.filter(({ id }) => id !== GENERATION_COLUMN).map(({ id }) => cells[cellKey(ALL_ROW, id)]),
      ...BOARD_GENERATIONS.map((generation) => cells[cellKey(generation, columnId)]),
    ]);
  }
  if (row === ALL_ROW) return chosenEntries(pool, BOARD_GENERATIONS.map((generation) => cells[cellKey(generation, columnId)]));
  if (columnId === GENERATION_COLUMN) {
    return chosenEntries(pool, BOARD_COLUMNS.filter(({ id }) => id !== GENERATION_COLUMN).map(({ id }) => cells[cellKey(row, id)]));
  }
  return pool.filter((entry) => column.accepts(entry) && (entry.generation === row || entry.introGeneration === row));
}

const numbers = (...list) => new Set(list.flat());
const BY_NUMBER = (set) => (entry) => isPlain(entry) && set.has(entry.number);

// Só a última forma de cada linha (Goodra de Hisui entra: é a forma regional do último estágio).
const PSEUDO_LEGENDARIES = numbers(149, 248, 373, 376, 445, 635, 706, 784, 887, 998);
// Lendários da capa dos jogos principais (sem as DLCs e sem o Eternatus, que não está em capa).
const COVER_LEGENDARIES = numbers(249, 250, 382, 383, 384, 483, 484, 487, 493, 643, 644, 646, 716, 717, 718, 791, 792, 800, 888, 889, 1007, 1008);
// As formas que estão na capa: Platinum, Black 2 / White 2, Ultra Sun / Ultra Moon e Sword / Shield.
const COVER_FORMS = new Set([
  'giratina-origin', 'kyurem-black', 'kyurem-white', 'necrozma-dusk', 'necrozma-dawn', 'zacian-crowned', 'zamazenta-crowned',
]);
// Uma linha de ave, de roedor e de inseto do começo de cada região (Kanto tem dois insetos: Caterpie e Weedle).
const REGIONAL_BIRDS = numbers(range(16, 18), 163, 164, 276, 277, range(396, 398), range(519, 521), range(661, 663), range(731, 733), range(821, 823), 940, 941);
const REGIONAL_MAMMALS = numbers(19, 20, 161, 162, 263, 264, 862, 399, 400, 504, 505, 659, 660, 734, 735, 819, 820, 915, 916);
const REGIONAL_BUGS = numbers(range(10, 15), 167, 168, range(265, 269), 401, 402, range(540, 542), range(664, 666), range(736, 738), range(824, 826), 917, 918);
// Evoluções que só chegaram em uma geração posterior à da linha (Crobat, Magnezone, Sylveon, Kleavor, Kingambit...).
const NEW_EVOLUTIONS = numbers(
  169, 182, 186, 196, 197, 199, 208, 212, 230, 233, 242,
  424, range(429, 430), range(461, 478),
  700,
  range(862, 867), range(899, 904),
  range(979, 983), 1018, 1019,
);
const BABIES = numbers(172, 173, 174, 175, 236, 238, 239, 240, 298, 360, 406, 433, 438, 439, 440, 446, 447, 458, 848);
const ULTRA_BEASTS = numbers(range(793, 799), range(803, 806));
const PARADOXES = numbers(range(984, 995), 1005, 1006, 1009, 1010, range(1020, 1023));
const EEVEELUTIONS = numbers(133, 134, 135, 136, 196, 197, 470, 471, 700);
// Os clones, sem a própria linha do Pikachu (Pichu, Pikachu, Raichu).
const PIKACHU_CLONES = numbers(311, 312, 417, 587, 702, 777, 877, range(921, 923));

/**
 * Categorias da parte de baixo. `accepts` limita a escolha quando a categoria tem critério nos dados; sem ele, vale
 * qualquer espécie ou forma regional. `kind: 'type'` e `kind: 'ball'` escolhem um tipo ou uma Poké Bola.
 */
export const BOARD_CATEGORIES = [
  { id: 'regional-bird', label: 'Ave regional', accepts: BY_NUMBER(REGIONAL_BIRDS) },
  { id: 'regional-mammal', label: 'Mamífero regional', accepts: BY_NUMBER(REGIONAL_MAMMALS) },
  { id: 'regional-bug', label: 'Inseto regional', accepts: BY_NUMBER(REGIONAL_BUGS) },
  { id: 'pseudo', label: 'Pseudo-lendário', accepts: BY_NUMBER(PSEUDO_LEGENDARIES) },
  { id: 'fossil', label: 'Fóssil', accepts: (entry) => isPlain(entry) && entry.isFossil },
  { id: 'baby', label: 'Bebê', accepts: BY_NUMBER(BABIES) },
  { id: 'cover-legendary', label: 'Lendário de capa', accepts: (entry) => (!entry.isForm && COVER_LEGENDARIES.has(entry.number)) || COVER_FORMS.has(entry.name) },
  { id: 'mythical', label: 'Mítico', accepts: (entry) => isPlain(entry) && entry.rarity === 'mythical' },
  { id: 'mega', label: 'Mega Evolução', accepts: (entry) => entry.isMega },
  { id: 'ultra-beast', label: 'Ultracriatura', accepts: BY_NUMBER(ULTRA_BEASTS) },
  { id: 'gigantamax', label: 'Gigantamax', accepts: (entry) => entry.isGmax },
  { id: 'paradox', label: 'Paradoxo', accepts: BY_NUMBER(PARADOXES) },
  { id: 'regional-form', label: 'Forma regional', accepts: (entry) => isPlain(entry) && Boolean(entry.region) },
  { id: 'new-evolution', label: 'Evolução nova', accepts: BY_NUMBER(NEW_EVOLUTIONS) },
  { id: 'eeveelution', label: 'Eeveelution', accepts: BY_NUMBER(EEVEELUTIONS) },
  { id: 'pikachu-clone', label: 'Clone do Pikachu', accepts: BY_NUMBER(PIKACHU_CLONES) },
  { id: 'pikachu-cosplay', label: 'Pikachu cosplay', accepts: (entry) => Boolean(entry.isCosplay) },
  // Sai sempre shiny; os Pikachus de boné e cosplay não têm versão shiny.
  { id: 'shiny', label: 'Shiny favorito', shiny: true, accepts: (entry) => !entry.isCosplay },
  { id: 'vivillon', label: 'Vivillon favorito', accepts: (entry) => entry.number === VIVILLON && !entry.isGmax },
  { id: 'alcremie', label: 'Alcremie favorito', accepts: (entry) => entry.number === ALCREMIE && !entry.isGmax },
  { id: 'type', label: 'Tipo', kind: 'type' },
  { id: 'ball', label: 'Poké Bola', kind: 'ball' },
];

export const TEAM_SIZE = 6;

// Só as Poké Bolas de verdade, pelas categorias da PokéAPI: o nome terminado em "-ball" pega Light Ball e Iron Ball.
const BALL_CATEGORIES = new Set(ITEMS.categories.flatMap(([category], index) => (/-balls$/.test(category) ? [index] : [])));
export const BALLS = ITEMS.items.filter(([, , category]) => BALL_CATEGORIES.has(category)).map(([, name]) => name);

/** Quem pode entrar em uma categoria (as de Pokémon). */
export function categoryCandidates(pool, categoryId) {
  const category = BOARD_CATEGORIES.find((candidate) => candidate.id === categoryId);
  if (!category || category.kind) return [];
  return pool.filter(category.accepts);
}

/** Quem pode entrar no time: espécies e formas regionais. */
export const teamCandidates = (pool) => pool.filter(isPlain);

/**
 * Formas da Pokédex que não são outro Pokémon: diferenças só de tamanho ou de detalhe, e estados que duram só a
 * batalha (o Darmanitan Zen fica, a pedido). As fêmeas com forma própria, a Magearna cor original e os Basculin listrados (o branco só em Hisui) ficam,
 * assim como Zygarde Completo, Greninja Ash e Palafin Herói.
 */
const NOT_ANOTHER_POKEMON = [
  /^gimmighoul-roaming$/,
  /^(pumpkaboo|gourgeist)-(small|large|super)$/,
  /^(zarude-dada|keldeo-resolute|mimikyu-busted|morpeko-hangry)$/,
  /^castform-/,
  /^cramorant-/,
  /^(meloetta-pirouette|aegislash-blade|wishiwashi-school|eiscue-noice)$/,
];
const isAnotherPokemon = (entry) => !NOT_ANOTHER_POKEMON.some((pattern) => pattern.test(entry.name));

// Estampas de Vivillon e cremes × doces de Alcremie: só nas categorias deles. A primeira de cada lista é a padrão.
const VIVILLON = 666;
const ALCREMIE = 869;
const VIVILLON_PATTERNS = [
  'meadow', 'icy-snow', 'polar', 'tundra', 'continental', 'garden', 'elegant', 'modern', 'marine', 'archipelago',
  'high-plains', 'sandstorm', 'river', 'monsoon', 'savanna', 'sun', 'ocean', 'jungle', 'fancy', 'poke-ball',
];
const ALCREMIE_CREAMS = ['vanilla-cream', 'ruby-cream', 'matcha-cream', 'mint-cream', 'lemon-cream', 'salted-cream', 'ruby-swirl', 'caramel-swirl', 'rainbow-swirl'];
const ALCREMIE_SWEETS = ['strawberry', 'berry', 'love', 'star', 'clover', 'flower', 'ribbon'];
const ALCREMIE_PATTERNS = ALCREMIE_SWEETS.flatMap((sweet) => ALCREMIE_CREAMS.map((cream) => `${cream}-${sweet}-sweet`));

// As outras estampas viram entradas próprias; o sprite tem o nome da forma (666-polar.png, 869-ruby-cream-love-sweet.png).
function patternEntries(base, patterns) {
  if (!base) return [];
  return patterns.slice(1).map((pattern) => ({ ...base, name: `${base.name}-${pattern}`, id: `${base.number}-${pattern}`, isForm: true, pattern }));
}

// Pikachus com roupa ou boné: só a categoria Pikachu cosplay (a Pokédex os deixa de fora).
const COSPLAY_PIKACHU = /^pikachu-(rock-star|belle|pop-star|phd|libre|cosplay|[a-z]+-cap)$/;

// Geração das Gigantamax: chegaram em Galar.
const GMAX_GENERATION = 8;

/**
 * Todos os Pokémon que o quadro aceita: a lista da Pokédex (`pokemonList`, espécies e formas, sem as cosméticas), as
 * Megas e Primais de megas.json e as Gigantamax (`varieties`: [{ id, name, types }] do índice) cuja base está na lista,
 * forma ou não (Meowstic fêmea, Urshifu Golpe Fluido; o Tatsugiri Droopy não está), e os Pikachus cosplay e de boné.
 */
export function boardPool(pokemonList, varieties = []) {
  const byName = new Map(pokemonList.filter((entry) => !entry.isForm).map((entry) => [entry.name, entry]));
  // A base de uma Mega ou Gigantamax pode ser uma forma (Meowstic fêmea, Urshifu Golpe Fluido, Toxtricity Grave).
  const baseByName = new Map(pokemonList.filter(isAnotherPokemon).map((entry) => [entry.name, entry]));
  const megaEntries = megas
    .filter((mega) => baseByName.has(mega.base))
    .map((mega) => {
      // baseId é o id da variedade (10025 na Meowstic fêmea); o número da espécie vem da base.
      const base = baseByName.get(mega.base);
      return {
        name: mega.name, id: mega.id, number: base.number, types: mega.types, isMega: true, isForm: true,
        generation: generationOfNumber(base.number), introGeneration: mega.generation, rarity: base.rarity ?? 'common',
      };
    });
  const gmax = varieties
    .filter(({ name }) => name.endsWith('-gmax') && baseByName.has(name.replace(/-gmax$/, '')))
    .map(({ id, name, types }) => {
      const base = baseByName.get(name.replace(/-gmax$/, ''));
      return { ...base, name, id, isForm: true, isGmax: true, introGeneration: GMAX_GENERATION, types: types?.length ? types : base.types };
    });
  const pikachu = byName.get('pikachu');
  const cosplay = pikachu ? varieties
    .filter(({ name }) => COSPLAY_PIKACHU.test(name))
    .map(({ id, name }) => ({ ...pikachu, name, id, isForm: true, isCosplay: true })) : [];
  const patterns = [...patternEntries(byName.get('vivillon'), VIVILLON_PATTERNS), ...patternEntries(byName.get('alcremie'), ALCREMIE_PATTERNS)];
  return [...pokemonList.filter(isAnotherPokemon), ...megaEntries, ...gmax, ...cosplay, ...patterns];
}

/**
 * O quadro só com o que cabe em cada espaço: tira Pokémon que não existem mais no pool ou que não se encaixam
 * (quadros salvos antes de as regras ficarem mais estritas). Devolve o mesmo objeto quando nada muda.
 */
export function sanitizeBoard(board, pool) {
  let changed = false;
  const fits = (candidates, name) => candidates.some((entry) => entry.name === name);
  // As células que dependem de outras (Geração, depois Todos) por último, já com as outras limpas.
  const stage = (key) => (key.startsWith(`${ALL_ROW}:`) ? 2 : 0) + (key.endsWith(`:${GENERATION_COLUMN}`) ? 1 : 0);
  const cells = {};
  for (const [key, name] of Object.entries(board.cells).sort(([a], [b]) => stage(a) - stage(b))) {
    const [row, column] = key.split(':');
    if (fits(cellCandidates(pool, row === ALL_ROW ? ALL_ROW : Number(row), column, cells), name)) cells[key] = name;
    else changed = true;
  }
  const allowed = teamCandidates(pool);
  const team = board.team.filter((name) => fits(allowed, name));
  if (team.length !== board.team.length) changed = true;
  const categories = {};
  for (const [id, value] of Object.entries(board.categories)) {
    const category = BOARD_CATEGORIES.find((candidate) => candidate.id === id);
    if (category?.kind || fits(categoryCandidates(pool, id), value)) categories[id] = value;
    else changed = true;
  }
  // O shiny só fica nos espaços preenchidos (o time, se ninguém dele saiu: as posições mudariam).
  const filled = (key) => {
    const [kind, rest] = key.split(/:(.*)/);
    if (kind === 'team') return team.length === board.team.length && Number(rest) < team.length;
    if (kind === 'category') return Boolean(categories[rest]);
    return Boolean(cells[key]);
  };
  const shiny = board.shiny.filter(filled);
  if (shiny.length !== board.shiny.length) changed = true;
  return changed ? { ...board, cells, team, categories, shiny } : board;
}

/** Chave de um espaço na lista de shiny: a da célula, `team:<posição>` ou `category:<id>`. */
export function slotKey(target) {
  if (target.kind === 'cell') return cellKey(target.row, target.column);
  if (target.kind === 'team') return `team:${target.slot}`;
  return `category:${target.id}`;
}

/** Se o espaço sai shiny: marcado pelo usuário, ou a categoria Shiny favorito. */
export function isShinySlot(board, target) {
  if (target.kind === 'category' && BOARD_CATEGORIES.find((category) => category.id === target.id)?.shiny) return true;
  return board.shiny.includes(slotKey(target));
}

export function toggleShiny(board, target) {
  const key = slotKey(target);
  return { ...board, shiny: board.shiny.includes(key) ? board.shiny.filter((saved) => saved !== key) : [...board.shiny, key] };
}

/**
 * Grava a escolha (ou esvazia, com `value` null) e, com o `pool`, limpa o que dependia do espaço (Geração e Todos).
 * No time, tirar um Pokémon puxa os seguintes para a esquerda, e o shiny vai junto.
 */
export function applyPick(board, target, value, pool) {
  let next;
  if (target.kind === 'cell') {
    const cells = { ...board.cells };
    if (value) cells[cellKey(target.row, target.column)] = value;
    else delete cells[cellKey(target.row, target.column)];
    next = { ...board, cells };
  } else if (target.kind === 'team') {
    const team = [...board.team];
    let { shiny } = board;
    if (value) team[Math.min(target.slot, team.length)] = value;
    else {
      team.splice(target.slot, 1);
      shiny = shiny.flatMap((key) => {
        const slot = key.startsWith('team:') ? Number(key.slice(5)) : -1;
        if (slot < 0) return [key];
        if (slot === target.slot) return [];
        return [slot > target.slot ? `team:${slot - 1}` : key];
      });
    }
    next = { ...board, team: team.slice(0, TEAM_SIZE), shiny };
  } else {
    const categories = { ...board.categories };
    if (value) categories[target.id] = value;
    else delete categories[target.id];
    next = { ...board, categories };
  }
  return pool ? sanitizeBoard(next, pool) : next;
}

/** Chave de uma célula do quadro no estado salvo. */
export const cellKey = (row, columnId) => `${row}:${columnId}`;

export const SPRITE_STYLES = [
  { id: 'pixel', label: 'Pixel art' },
  { id: 'home', label: 'HOME' },
];

/**
 * Ordem de tentativa do sprite de um Pokémon: [{ src, pixel }]. O HOME normal é a miniatura local da grade
 * (scripts/build-grid-sprites.mjs); o shiny vem da PokéAPI, reduzido pelo wsrv.nl. Sem o HOME, cai na pixel art, e
 * sem o shiny, no normal.
 */
export function boardSpriteSources(id, style, shiny = false) {
  const pixel = [
    ...(shiny ? [{ src: thumbnailSpriteUrl(id, { shiny: true }), pixel: true }] : []),
    { src: thumbnailSpriteUrl(id), pixel: true },
  ];
  if (style !== 'home') return pixel;
  const home = shiny ? resizedImageUrl(`${SPRITES_BASE}/pokemon/other/home/shiny/${id}.png`, 192) : gridSpriteUrl(id, 'home');
  return [{ src: home, pixel: false }, ...pixel];
}

/**
 * Escala do recorte (`crop`: { w, h }) em uma caixa de `size` px: a pixel art amplia por inteiro (pixels quadrados) e
 * só reduz quando não cabe; a arte lisa sempre ocupa a caixa.
 */
export function boardSpriteScale(crop, size, pixel) {
  const fit = size / Math.max(crop.w, crop.h, 1);
  return pixel && fit >= 1 ? Math.floor(fit) : fit;
}

export const EMPTY_BOARD = Object.freeze({ title: '', style: 'pixel', cells: {}, team: [], categories: {}, shiny: [] });

const TEXT_LIMIT = 40;
const isName = (value) => typeof value === 'string' && /^[a-z0-9-]{1,60}$/.test(value);
const isSlotKey = (value) => typeof value === 'string' && /^(([1-9]|all):[a-z-]+|team:[0-5]|category:[a-z-]+)$/.test(value);

/** O quadro salvo, só com o que tem a forma certa (o localStorage pode vir de outra versão ou ter sido editado). */
export function parseBoard(text) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    return EMPTY_BOARD;
  }
  if (!raw || typeof raw !== 'object') return EMPTY_BOARD;
  const cells = {};
  for (const [savedKey, value] of Object.entries(raw.cells ?? {})) {
    // A coluna "mega" virou "form" (Forma alt.), que também aceita as Megas.
    const key = savedKey.replace(/:mega$/, ':form');
    const [row, column] = key.split(':');
    const validRow = row === ALL_ROW || BOARD_GENERATIONS.includes(Number(row));
    if (validRow && BOARD_COLUMNS.some((candidate) => candidate.id === column) && isName(value)) cells[key] = value;
  }
  const categories = {};
  for (const category of BOARD_CATEGORIES) {
    const value = raw.categories?.[category.id];
    const valid = { type: () => TYPE_NAMES.includes(value), ball: () => BALLS.includes(value) }[category.kind] ?? (() => isName(value));
    if (valid()) categories[category.id] = value;
  }
  const team = Array.isArray(raw.team) ? raw.team.filter(isName).slice(0, TEAM_SIZE) : [];
  const title = typeof raw.title === 'string' ? raw.title.slice(0, TEXT_LIMIT) : '';
  const style = SPRITE_STYLES.some((option) => option.id === raw.style) ? raw.style : EMPTY_BOARD.style;
  const shiny = Array.isArray(raw.shiny) ? [...new Set(raw.shiny.filter(isSlotKey))] : [];
  return { title, style, cells, team, categories, shiny };
}

export const serializeBoard = (board) => {
  const empty = !board.title && board.style === EMPTY_BOARD.style && !board.team.length
    && !Object.keys(board.cells).length && !Object.keys(board.categories).length && !board.shiny.length;
  return empty ? null : JSON.stringify(board);
};

const isEmptyBoard = (board) => serializeBoard(board) === null;

/**
 * Junta o quadro do navegador (`local`) com o da conta (`remote`, o objeto salvo, ou null se a conta nunca salvou).
 * A conta vence quando tem quadro; `replaced` é o do navegador que ela tirou da tela (para o "Desfazer"), ou null se
 * ele estava vazio ou era igual. Sem quadro na conta, fica o do navegador, que sobe na primeira gravação.
 */
export function reconcileBoards(local, remote) {
  if (!remote || typeof remote !== 'object') return { board: local, replaced: null };
  const board = parseBoard(JSON.stringify(remote));
  const same = JSON.stringify(board) === JSON.stringify(local);
  return { board, replaced: same || isEmptyBoard(local) ? null : local };
}

/** Quantos espaços do quadro estão preenchidos e quantos existem (gerações + linha de baixo + time + categorias). */
export function boardProgress(board) {
  const total = (BOARD_GENERATIONS.length + 1) * BOARD_COLUMNS.length + TEAM_SIZE + BOARD_CATEGORIES.length;
  const done = Object.keys(board.cells).length + board.team.length + Object.keys(board.categories).length;
  return { done, total };
}

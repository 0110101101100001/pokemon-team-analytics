import { hasSwappedGen5Front, hasWrongGen5Sprite, resizedImageUrl, spriteCdnUrl } from '../services/sprites';

/*
  Sprites por geração (modal da ficha): cada entrada aponta para um nó do objeto `sprites` de /pokemon/{id} da PokéAPI.
  `kind` decide o desenho: 'pixel' (Gerações 1 a 5 e Showdown) é ampliado por múltiplo inteiro e sem suavização;
  'art' (artes e os renders 3D de baixa resolução das Gerações 6 a 8) cabe no espaço em escala contínua, suavizado.
  `transparent`: o jogo tem a versão sem o fundo branco (`front_transparent`), usada antes da `front_default`.
  `animated` lê o nó `animated` do jogo, que tem o `front_*` parado no mesmo nó (o quadro de movimento reduzido).
  Conferido na API (Metapod, Pikachu, Greninja, Sprigatito): o Dream World é `other.dream_world` e só tem o sprite
  normal; BDSP vem em versions.generation-viii; Crystal e Black/White têm o nó `animated`; Showdown e Ultra Sun/Ultra
  Moon já vêm em GIF, sem quadro parado (o modal congela o primeiro quadro).
  `lastNumber`: o último número da Pokédex que os jogos do grupo têm (BDSP, na Geração 8, só vai até Sinnoh); depois
  dele o grupo some. A Geração 5 não tem: a PokéAPI completa o Black/White com sprites de fãs para os números
  seguintes, e eles ficam (menos os trocados, como o do Silicobra: hasWrongGen5Sprite).
  Variação de gênero: quando o nó do jogo tem `front_female` (ou `front_shiny_female`), a fêmea entra logo depois do
  sprite padrão, com "♀" no nome. Só os Pokémon com diferença visível têm esses campos (Venusaur, Pikachu, Hippowdon...).
*/
const version = (generation, game) => ['versions', generation, game];

export const SPRITE_GROUPS = [
  {
    label: 'Outros',
    entries: [
      { id: 'default', label: 'Padrão', path: [], kind: 'pixel' },
      { id: 'artwork', label: 'Arte oficial', path: ['other', 'official-artwork'], kind: 'art' },
      { id: 'home', label: 'HOME', path: ['other', 'home'], kind: 'art' },
      { id: 'dream-world', label: 'Dream World', path: ['other', 'dream_world'], kind: 'art' },
      { id: 'showdown', label: 'Showdown', path: ['other', 'showdown'], kind: 'pixel' },
    ],
  },
  {
    label: 'Geração 1',
    lastNumber: 151,
    entries: [
      { id: 'red-blue', label: 'Red/Blue', path: version('generation-i', 'red-blue'), kind: 'pixel', transparent: true },
      { id: 'yellow', label: 'Yellow', path: version('generation-i', 'yellow'), kind: 'pixel', transparent: true },
    ],
  },
  {
    label: 'Geração 2',
    lastNumber: 251,
    entries: [
      { id: 'crystal', label: 'Crystal', path: version('generation-ii', 'crystal'), kind: 'pixel', transparent: true },
      // O GIF do Crystal já é transparente; o quadro parado usa a versão sem fundo.
      { id: 'crystal-animated', label: 'Crystal (animado)', path: version('generation-ii', 'crystal'), kind: 'pixel', animated: true, transparent: true },
      { id: 'gold', label: 'Gold', path: version('generation-ii', 'gold'), kind: 'pixel', transparent: true },
      { id: 'silver', label: 'Silver', path: version('generation-ii', 'silver'), kind: 'pixel', transparent: true },
    ],
  },
  {
    label: 'Geração 3',
    lastNumber: 386,
    entries: [
      { id: 'emerald', label: 'Emerald', path: version('generation-iii', 'emerald'), kind: 'pixel' },
      { id: 'firered-leafgreen', label: 'FireRed/LeafGreen', path: version('generation-iii', 'firered-leafgreen'), kind: 'pixel' },
      { id: 'ruby-sapphire', label: 'Ruby/Sapphire', path: version('generation-iii', 'ruby-sapphire'), kind: 'pixel' },
    ],
  },
  {
    label: 'Geração 4',
    lastNumber: 493,
    entries: [
      { id: 'diamond-pearl', label: 'Diamond/Pearl', path: version('generation-iv', 'diamond-pearl'), kind: 'pixel' },
      { id: 'heartgold-soulsilver', label: 'HeartGold/SoulSilver', path: version('generation-iv', 'heartgold-soulsilver'), kind: 'pixel' },
      { id: 'platinum', label: 'Platinum', path: version('generation-iv', 'platinum'), kind: 'pixel' },
    ],
  },
  {
    label: 'Geração 5',
    entries: [
      { id: 'black-white', label: 'Black/White', path: version('generation-v', 'black-white'), kind: 'pixel' },
      { id: 'black-white-animated', label: 'Black/White (animado)', path: version('generation-v', 'black-white'), kind: 'pixel', animated: true },
    ],
  },
  {
    label: 'Geração 6',
    lastNumber: 721,
    entries: [
      { id: 'x-y', label: 'X/Y', path: version('generation-vi', 'x-y'), kind: 'art' },
      { id: 'omega-ruby-alpha-sapphire', label: 'Omega Ruby/Alpha Sapphire', path: version('generation-vi', 'omega-ruby-alpha-sapphire'), kind: 'art' },
    ],
  },
  {
    label: 'Geração 7',
    lastNumber: 807,
    entries: [
      { id: 'ultra-sun-ultra-moon', label: 'Ultra Sun/Ultra Moon', path: version('generation-vii', 'ultra-sun-ultra-moon'), kind: 'art' },
    ],
  },
  {
    label: 'Geração 8',
    lastNumber: 493,
    entries: [
      { id: 'brilliant-diamond-shining-pearl', label: 'Brilliant Diamond/Shining Pearl', path: version('generation-viii', 'brilliant-diamond-shining-pearl'), kind: 'art' },
    ],
  },
];

const nodeAt = (sprites, path) => path.reduce((node, key) => node?.[key], sprites);

// Campos de cada estado, do preferido ao de reserva: sem a versão transparente, vale a com fundo branco.
// A fêmea não tem versão transparente: as diferenças de gênero começam na Geração 4.
// `facing` é 'front' ou 'back': os campos de costas têm o mesmo nome com back_ (artes oficiais, HOME e Dream World
// não têm costas e somem).
const fieldsFor = (facing, color, female) => {
  const prefix = color === 'shiny' ? `${facing}_shiny` : facing;
  if (female) return { transparent: [`${prefix}_female`], plain: [`${prefix}_female`] };
  const plain = color === 'shiny' ? prefix : `${facing}_default`;
  return { transparent: [`${prefix}_transparent`, plain], plain: [plain] };
};

const sources = (url) => [...new Set([spriteCdnUrl(url), url])];
// A arte oficial e o HOME têm até 512 px e cabem em uma caixa de 112: vêm reduzidos pelo wsrv.nl, com os originais de
// reserva. Os sprites dos jogos já são pequenos.
const LARGE_ART = new Set(['artwork', 'home']);
const ART_WIDTH = 224;
const artSources = (url) => [...new Set([resizedImageUrl(spriteCdnUrl(url), ART_WIDTH), ...sources(url)])];
const firstOf = (node, fields) => fields.map((field) => node?.[field]).find(Boolean) ?? null;
// Os arquivos da PokéAPI se chamam pelo id do Pokémon ou da forma (".../x-y/5.png"): o nome confere a entrada.
const belongsTo = (url, pokemonId) => pokemonId == null || new RegExp(`/${pokemonId}\\.(png|gif|svg|webp)$`, 'i').test(url);

/**
 * Grupos com as entradas que existem para estes `sprites`: entrada sem URL some, e grupo vazio também. Uma URL cujo
 * arquivo não é do `pokemonId` (outra forma ou outro Pokémon) também some e vai para `rejected`.
 * Cada entrada sai com as URLs na CDN e no GitHub (a CDN recusa alguns arquivos com 403), `animated` (é GIF),
 * `stillUrls` (o quadro parado do mesmo jogo, quando a API tem um) e `whiteBackground` (só achou a versão com fundo
 * branco: o modal apaga esse fundo).
 */
export function spriteGroups(sprites, { shiny = false, back = false, pokemonId = null, speciesNumber = null } = {}) {
  const color = shiny ? 'shiny' : 'normal';
  const facing = back ? 'back' : 'front';
  const rejected = [];

  // A entrada do jogo em um gênero; null se a API não tem esse sprite (ou ele é de outro Pokémon).
  const build = (entry, female) => {
    // O animado de frente de Black/White do Typhlosion de Hisui vem com normal e shiny trocados: pede o outro.
    const swapped = entry.id === 'black-white-animated' && !back && hasSwappedGen5Front(pokemonId);
    const fields = fieldsFor(facing, swapped ? (shiny ? 'normal' : 'shiny') : color, female);
    const id = female ? `${entry.id}-female` : entry.id;
    const node = nodeAt(sprites, entry.path);
    const staticFields = entry.transparent ? fields.transparent : fields.plain;
    const raw = entry.animated ? node?.animated?.[fields.plain[0]] : firstOf(node, staticFields);
    if (!raw) return null;
    if (!belongsTo(raw, pokemonId)) {
      rejected.push({ id, url: raw });
      return null;
    }
    const still = entry.animated ? firstOf(node, staticFields) : null;
    const plainOnly = (url) => entry.transparent && !female && url === node?.[fields.plain[0]];
    return {
      id,
      label: female ? `${entry.label} ♀` : entry.label,
      kind: entry.kind,
      animated: /\.gif$/i.test(raw),
      urls: LARGE_ART.has(entry.id) ? artSources(raw) : sources(raw),
      stillUrls: still ? sources(still) : null,
      whiteBackground: entry.animated ? Boolean(still && plainOnly(still)) : plainOnly(raw),
    };
  };

  const groups = SPRITE_GROUPS
    .filter((group) => speciesNumber == null || (group.lastNumber == null
      ? !(group.label === 'Geração 5' && hasWrongGen5Sprite(speciesNumber))
      : speciesNumber <= group.lastNumber))
    .map((group) => ({
      label: group.label,
      entries: group.entries.flatMap((entry) => [build(entry, false), build(entry, true)].filter(Boolean)),
    }))
    .filter((group) => group.entries.length > 0);
  return { groups, rejected };
}

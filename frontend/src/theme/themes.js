/*
  Os 22 temas, em um objeto só: id, nome, grupo (claro, escuro ou especial), modo (claro ou escuro), o Pokémon da
  prévia, o sprite e os arquivos de logo em public/. Os quatorze especiais têm ainda `fx` (a decoração animada de
  ThemeFx); além da cor, mudam textura e enfeites (themes-personality.css).
  As cores moram em themes.css (a fonte única); a lista de ids se repete no script do <head> de index.html,
  que roda antes de qualquer módulo. O nome do arquivo de logo é a fonte da verdade: o Darkrai usa os de
  "darkraishiny". Todas saem das artes em design/logos-2026 pelo scripts/build-logos.mjs, que também gera as WebP
  (o formato usado) a partir dos PNG.
*/
export const DEFAULT_THEME = 'smeargle';

/*
  Tema padrão pela data (de quem não está logado ou nunca escolheu um): o Pokémon Day (27 de fevereiro) tem o Pikachu,
  o 1º de abril, o Zoroark, o Dia de Star Wars (4 de maio), o Serperior, o aniversário do site (9 de outubro), o Heracross,
  e os dois Dias dos Namorados (14 de fevereiro e 12 de junho), o Maushold; um dia ganha do mês (e o 14/2 é outro dia que o
  27/2). Por mês, Verão em janeiro, Devoradores de Estrelas em março (o filme estreou no Brasil em 19/3/2026), Páscoa em
  abril, Antes que o Café Esfrie em maio (o Dia Nacional do Café é 24/5), Festa Junina em junho, Memórias do Subsolo em
  agosto (o mês do desgosto), Halloween em outubro, Noites Brancas em novembro (Dostoiévski nasceu em 11/11/1821) e Natal
  em dezembro; no resto, o Smeargle. Mês (0 = janeiro) e dia são os do relógio do navegador. O script do <head> de
  index.html repete a regra.
*/
export const SEASONAL_DAYS = {
  '1-14': 'maushold', '1-27': 'pikachu', '3-1': 'zoroark', '4-4': 'serperior', '5-12': 'maushold', '9-9': 'heracross',
};
export const SEASONAL_THEMES = {
  0: 'wailord', 2: 'nickit', 3: 'scorbunny', 4: 'eevee', 5: 'alcremie', 7: 'chandelure', 9: 'mimikyu', 10: 'mr-rime',
  11: 'delibird',
};

/** O tema padrão na data dada (hoje, sem argumento). A única regra de precedência: dia > mês > Smeargle. */
export const defaultThemeFor = (date = new Date()) =>
  SEASONAL_DAYS[`${date.getMonth()}-${date.getDate()}`] ?? SEASONAL_THEMES[date.getMonth()] ?? DEFAULT_THEME;

// Dias de festa (aniversário do site, Dias dos Namorados, a estreia de Devoradores de Estrelas, o Dia de Star Wars, o Dia
// Nacional do Café, o Halloween e o aniversário de Dostoiévski): quem escolheu outro tema recebe, uma vez no dia, o convite
// para experimentar o do dia.
const PARTY_DAYS = {
  '1-14': 'maushold', '2-19': 'nickit', '4-4': 'serperior', '4-24': 'eevee', '5-12': 'maushold', '9-9': 'heracross',
  '9-31': 'mimikyu', '10-11': 'mr-rime',
};

/** O tema da festa na data dada, ou null fora do dia. */
export const partyThemeFor = (date = new Date()) => PARTY_DAYS[`${date.getMonth()}-${date.getDate()}`] ?? null;

// Tamanhos exibidos das logos (os mesmos em todos os temas); a reduzida é um arquivo de cerca de 3x.
export const LOGO_SIZE = { width: 495, height: 96 };
export const REDUCED_LOGO_SIZE = { width: 377, height: 60 };

/*
  As logos ficam 7 dias no cache do navegador (netlify.toml, /logo-*). Ao trocar a arte de um tema, aumente a `version`
  dele: o ?v= muda o endereço e quem já visitou baixa a nova na hora. LOGO_REVISION vale para todas: sobe quando o
  recorte do build:logos muda (3: o slogan saiu da logo completa).
*/
const LOGO_REVISION = 3;
const logos = (file, version = 0) => {
  const query = `?v=${LOGO_REVISION + version}`;
  return {
    logo: { src: `/logo-${file}.webp${query}`, src2x: `/logo-${file}@2x.webp${query}`, ...LOGO_SIZE },
    reducedLogo: { src: `/logo-reduzida-${file}.webp${query}`, ...REDUCED_LOGO_SIZE },
  };
};

// `pokemon` é quem aparece na prévia do tema (Configurações → Aparência): número da Pokédex, tipos, se é shiny e o
// nome da espécie quando ele não é o id do tema (ninetales-shiny mostra "Ninetales").
// `label` (opcional) substitui o nome quando ele não sai de um id; `number` é null quando não há número na Pokédex.
const pokemon = (number, types, shiny = false, species = null) => ({ number, types, shiny, species });

/*
  Sprite do tema (prévia do seletor e onde mais aparecer o Pokémon do tema): um destes formatos, nunca um id solto
  no componente.
    { pokeapiId, shiny? }  pixel art da PokéAPI pelo número;
    { src, aspect? } | { srcs }   arquivos locais em public/sprites/temas/ (srcs: lado a lado; aspect: largura/altura
                           de uma imagem larga; pixelated: pixel art, sem suavizar).
  Sem `sprite`, o tema usa o número do `pokemon` (abaixo, em THEMES).
*/
const LOCAL_SPRITES = '/sprites/temas';

export const THEMES = [
  {
    id: 'smeargle', name: 'Smeargle', group: 'light', pokemon: pokemon(235, ['normal']), ...logos('smeargle'),
  },
  {
    id: 'wailord', name: 'Verão · Wailord', group: 'especial', mode: 'light', fx: 'verao',
    pokemon: pokemon(321, ['water']), ...logos('wailord', 2),
  },
  {
    id: 'empoleon', name: 'Empoleon', group: 'light', pokemon: pokemon(395, ['water', 'steel']), ...logos('empoleon'),
  },
  {
    id: 'groudon', name: 'Groudon', group: 'dark', pokemon: pokemon(383, ['ground']), ...logos('groudon'),
  },
  {
    id: 'zoroark', name: '1º de abril · Zoroark', group: 'especial', mode: 'dark', fx: 'ilusao',
    // A logo tem o "e" de "pedia" de cabeça para baixo de propósito (a pegadinha do 1º de abril): não "corrigir".
    pokemon: pokemon(571, ['dark']), ...logos('zoroark', 2),
  },
  {
    // Agosto: o lustre que mora no porão de Memórias do Subsolo (Dostoiévski) e espia pela fresta do assoalho.
    id: 'chandelure', name: 'Memórias do Subsolo · Chandelure', group: 'especial', mode: 'dark', fx: 'subsolo',
    pokemon: pokemon(609, ['ghost', 'fire']), ...logos('chandelure', 1),
  },
  {
    // 4 de maio, o Dia de Star Wars: o sabre verde do Qui-Gon, o dourado da República e o pântano de Dagobah, que no fim
    // da página vira o deserto de Duna.
    id: 'serperior', name: 'Dia de Star Wars · Serperior', group: 'especial', mode: 'dark', fx: 'forca',
    pokemon: pokemon(497, ['grass']), ...logos('serperior', 4),
  },
  {
    // O único tema que muda fontes e formato (cantos, borda de pixel, botões): themes-personality.css.
    id: 'pikachu', name: 'Pokémon Day · Pikachu', group: 'especial', mode: 'light', fx: 'gameboy',
    pokemon: pokemon(25, ['electric']), ...logos('pikachu', 2),
    // O Pikachu do Pokémon Yellow (PokéAPI, generation-i/yellow/transparent/25.png) nos 4 verdes do Game Boy.
    sprite: { src: `${LOCAL_SPRITES}/pikachu-yellow.png`, pixelated: true },
    // Só pixel art: nos cards, o 2D parado; na ficha, o 2D animado ou o parado (o primeiro é o que vale no lugar dos
    // outros estilos escolhidos nas Preferências).
    spriteStyles: { grid: ['2d'], hero: ['2d-animated', '2d'] },
  },
  {
    id: 'sylveon', name: 'Sylveon', group: 'light', pokemon: pokemon(700, ['fairy']), ...logos('sylveon', 2),
  },
  {
    id: 'haxorus', name: 'Haxorus', group: 'dark', pokemon: pokemon(612, ['dragon']), ...logos('haxorus'),
  },
  {
    // Aniversário da Smearglepedia (9 de outubro): reino de insetos à noite, velas de alma e bolo.
    id: 'heracross', name: 'Aniversário · Heracross', group: 'especial', mode: 'dark', fx: 'aniversario',
    pokemon: pokemon(214, ['bug', 'fighting']), ...logos('heracross', 3),
  },
  {
    id: 'darkrai', name: 'Darkrai Shiny', group: 'dark', pokemon: pokemon(491, ['dark'], true), ...logos('darkraishiny'),
  },
  {
    id: 'aggron', name: 'Aggron', group: 'dark', pokemon: pokemon(306, ['steel', 'rock']), ...logos('aggron'),
  },
  {
    // O id tem hífen; os arquivos de logo, não (logo-ninetalesshiny.png).
    id: 'ninetales-shiny', name: 'Ninetales Shiny', group: 'light', pokemon: pokemon(38, ['fire'], true, 'ninetales'), ...logos('ninetalesshiny'),
  },
  {
    // Dia dos Namorados (14/2 e 12/6): família de ratinhos, mordidas e corações.
    id: 'maushold', name: 'Dia dos Namorados · Maushold', group: 'especial', mode: 'light', fx: 'namorados',
    pokemon: pokemon(925, ['normal']), ...logos('maushold', 2),
  },
  // Especiais: o grupo é "especial" e o modo vem à parte.
  {
    id: 'delibird', name: 'Natal · Delibird', group: 'especial', mode: 'light', fx: 'natal',
    pokemon: pokemon(225, ['ice', 'flying'], false, 'delibird'), ...logos('delibird'),
  },
  {
    id: 'scorbunny', name: 'Páscoa · Scorbunny', group: 'especial', mode: 'light', fx: 'pascoa',
    pokemon: pokemon(813, ['fire'], false, 'scorbunny'), ...logos('scorbunny'),
  },
  {
    id: 'alcremie', name: 'Festa Junina · Alcremie', group: 'especial', mode: 'light', fx: 'junina',
    pokemon: pokemon(869, ['fairy'], false, 'alcremie'), ...logos('alcremie'),
  },
  {
    // Outubro: o pano do Mimikyu no lugar da máscara de Pânico, e uma prateleira de locadora com outros filmes de terror.
    id: 'mimikyu', name: 'Halloween · Mimikyu', group: 'especial', mode: 'dark', fx: 'halloween',
    pokemon: pokemon(778, ['ghost', 'fairy']), ...logos('mimikyu'),
  },
  {
    // Março: a linha de Petrova que vira cauda de raposa (Devoradores de Estrelas, o Project Hail Mary).
    id: 'nickit', name: 'Devoradores de Estrelas · Nickit', group: 'especial', mode: 'dark', fx: 'petrova',
    pokemon: pokemon(827, ['dark']), ...logos('nickit'),
  },
  {
    // Novembro: a noite que não escurece, com o chapéu e a bengala do Mr. Rime (Noites Brancas, de Dostoiévski).
    id: 'mr-rime', name: 'Noites Brancas · Mr. Rime', group: 'especial', mode: 'light', fx: 'noites',
    pokemon: { ...pokemon(866, ['ice', 'psychic']), label: 'Mr. Rime' }, ...logos('mr-rime'),
  },
  {
    // Maio: o balcão de Antes que o Café Esfrie (Toshikazu Kawaguchi), com uma xícara para cada evolução da Eevee.
    id: 'eevee', name: 'Antes que o Café Esfrie · Eevee', group: 'especial', mode: 'light', fx: 'cafe',
    pokemon: pokemon(133, ['normal']), ...logos('eevee'),
  },
].map((theme) => ({
  mode: theme.group,
  sprite: { pokeapiId: theme.pokemon.number, shiny: theme.pokemon.shiny },
  ...theme,
}));

/** URLs do sprite de um tema (uma ou mais), se é pixel art e a proporção (largura/altura) de cada imagem; `base` é o endereço dos sprites da PokéAPI. */
export function themeSpriteSources(theme, base) {
  const { sprite } = theme;
  if (sprite.srcs) return { srcs: sprite.srcs, pixelated: Boolean(sprite.pixelated), aspect: 1 };
  if (sprite.src) return { srcs: [sprite.src], pixelated: Boolean(sprite.pixelated), aspect: sprite.aspect ?? 1 };
  return { srcs: [`${base}/pokemon/${sprite.shiny ? 'shiny/' : ''}${sprite.pokeapiId}.png`], pixelated: true, aspect: 1 };
}

export const THEME_IDS = THEMES.map((theme) => theme.id);

export const THEME_GROUPS = [
  { id: 'light', label: 'Modo claro' },
  { id: 'dark', label: 'Modo escuro' },
  { id: 'especial', label: 'Especiais' },
];

export const MODE_LABELS = { light: 'modo claro', dark: 'modo escuro' };

/**
 * O estilo de sprite que o tema deixa usar (`kind`: 'grid', cards e Lista; 'hero', o alto da ficha): o escolhido, se
 * o tema não limita ou se ele está na lista; senão, o primeiro da lista do tema.
 */
export function spriteStyleInTheme(style, theme, kind) {
  const allowed = THEMES.find((candidate) => candidate.id === theme)?.spriteStyles?.[kind];
  return !allowed || allowed.includes(style) ? style : allowed[0];
}

/** Decoração animada do tema (ThemeFx), ou null nos 8 temas só de cor. */
export const fxFor = (theme) => THEMES.find((candidate) => candidate.id === theme)?.fx ?? null;

export const isThemeId = (value) => THEME_IDS.includes(value);

export const THEME_LOGOS = Object.fromEntries(THEMES.map(({ id, logo, reducedLogo }) => [id, { logo, reducedLogo }]));

export const logosFor = (theme) => THEME_LOGOS[theme] ?? THEME_LOGOS[DEFAULT_THEME];

/** Baixa antes as duas logos de um tema (hover ou foco no cartão da tela Aparência): a troca já sai pronta. */
export function prefetchThemeLogos(theme) {
  const { logo, reducedLogo } = logosFor(theme);
  const full = new Image();
  full.srcset = `${logo.src} 1x, ${logo.src2x} 2x`;
  full.src = logo.src;
  new Image().src = reducedLogo.src;
}

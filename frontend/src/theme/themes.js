/*
  Os 17 temas, em um objeto só: id, nome, modo (claro ou escuro, que é também o grupo no seletor), o Pokémon da
  prévia, o sprite e os arquivos de logo em public/. Dezesseis deles, os especiais, têm ainda `fx` (a decoração animada de
  ThemeFx); além da cor, mudam textura e enfeites (themes-personality.css).
  As cores moram em themes.css (a fonte única); a lista de ids se repete no script do <head> de index.html,
  que roda antes de qualquer módulo. O nome do arquivo de logo é a fonte da verdade: o Darkrai usa os de
  "darkraishiny". Todas saem das artes em design/logos-2026 pelo scripts/build-logos.mjs, que também gera as WebP
  (o formato usado) a partir dos PNG.
*/
export const DEFAULT_THEME = 'smeargle';

/*
  Tema padrão pela data (de quem não está logado ou nunca escolheu um): o 1º de abril tem o Zoroark, o Dia de Star
  Wars (4 de maio), o Serperior, os dois Dias dos Namorados (14 de fevereiro e 12 de junho), o Maushold, e o aniversário
  do dev (9 de outubro), o Darkrai; um dia ganha do mês. Por mês, Verão em janeiro, Devoradores de
  Estrelas em março (o filme estreou no Brasil em 19/3/2026),
  Páscoa em abril, Antes que o Café Esfrie em maio (o Dia Nacional do Café é 24/5), Festa Junina em junho, Memórias do
  Subsolo em agosto (o mês do desgosto), Halloween em outubro, Noites Brancas em novembro (Dostoiévski nasceu em
  11/11/1821) e Natal em dezembro; no resto, o Smeargle. Mês (0 = janeiro) e dia são os do relógio do navegador. O
  script do <head> de index.html repete a regra.
*/
export const SEASONAL_DAYS = {
  '1-14': 'maushold', '3-1': 'zoroark', '4-4': 'serperior', '5-12': 'maushold', '9-9': 'darkrai',
};
export const SEASONAL_THEMES = {
  0: 'wailord', 2: 'nickit', 3: 'scorbunny', 4: 'eevee', 5: 'alcremie', 7: 'chandelure', 9: 'mimikyu', 10: 'mr-rime',
  11: 'delibird',
};

/** O tema padrão na data dada (hoje, sem argumento). A única regra de precedência: dia > mês > Smeargle. */
export const defaultThemeFor = (date = new Date()) =>
  SEASONAL_DAYS[`${date.getMonth()}-${date.getDate()}`] ?? SEASONAL_THEMES[date.getMonth()] ?? DEFAULT_THEME;

// Dias de festa (Dias dos Namorados, a estreia de Devoradores de Estrelas, o Dia de Star Wars, o Dia
// Nacional do Café, o Halloween e o aniversário de Dostoiévski): quem escolheu outro tema recebe, uma vez no dia, o convite
// para experimentar o do dia.
const PARTY_DAYS = {
  '1-14': 'maushold', '2-19': 'nickit', '4-4': 'serperior', '4-24': 'eevee', '5-12': 'maushold',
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
// nome da espécie quando ele não é o id do tema.
// `label` (opcional) substitui o nome quando ele não sai de um id; `number` é null quando não há número na Pokédex.
const pokemon = (number, types, shiny = false, species = null) => ({ number, types, shiny, species });

/*
  Sprite do tema (prévia do seletor e onde mais aparecer o Pokémon do tema): { pokeapiId, shiny? }, a pixel art da
  PokéAPI pelo número, nunca um id solto no componente. Sem `sprite`, o tema usa o número do `pokemon` (abaixo, em
  THEMES).
*/
export const THEMES = [
  {
    id: 'smeargle', name: 'Smeargle', mode: 'light', pokemon: pokemon(235, ['normal']), ...logos('smeargle', 2),
  },
  {
    id: 'wailord', name: 'Verão · Wailord', mode: 'light', fx: 'verao',
    pokemon: pokemon(321, ['water']), ...logos('wailord', 2),
  },
  {
    // O Groudon em lava: letras chapadas que derretem na logo e contorno a tinta na borda do header. Nos textos, ele é do Inter
    // e o Kyogre, do Grêmio. Não tem data: só por escolha.
    id: 'groudon', name: 'Groudon', mode: 'dark', fx: 'magma',
    pokemon: pokemon(383, ['ground']), ...logos('groudon', 3),
  },
  {
    // 1º de abril: "Ilusão", música do Lvcas e habilidade do Zoroark. A parede racha e mostra o vermelho por baixo. Na logo, o
    // rombo do "p" é um V (de Lvcas) e a cobra que morde o rabo no pingo do "i" é "Uroboros", outra música dele.
    id: 'zoroark', name: '1º de abril · Zoroark', mode: 'dark', fx: 'ilusao',
    pokemon: pokemon(571, ['dark']), ...logos('zoroark', 3),
  },
  {
    // Agosto: o lustre que mora no porão de Memórias do Subsolo (Dostoiévski) e espia pela fresta do assoalho.
    id: 'chandelure', name: 'Memórias do Subsolo · Chandelure', mode: 'dark', fx: 'subsolo',
    pokemon: pokemon(609, ['ghost', 'fire']), ...logos('chandelure', 1),
  },
  {
    // 4 de maio, o Dia de Star Wars: o sabre verde do Qui-Gon, o dourado da República e o pântano de Dagobah. Na logo, a Força
    // ergue o "pedia" da água, debaixo dos dois sóis de Tatooine: cada letra flutua de um jeito, de propósito.
    id: 'serperior', name: 'Dia de Star Wars · Serperior', mode: 'dark', fx: 'forca',
    pokemon: pokemon(497, ['grass']), ...logos('serperior', 6),
  },
  {
    // Berserk, de Kentaro Miura, nas cores do Haxorus: o corte, a espada enorme e o eclipse. Não tem data: só por escolha.
    id: 'haxorus', name: 'Haxorus', mode: 'dark', fx: 'berserk',
    pokemon: pokemon(612, ['dragon']), ...logos('haxorus', 1),
  },
  {
    // A Noite Estrelada, de Van Gogh (1889, domínio público), nas cores do Heracross: o céu em pinceladas e a lua. Não
    // tem data: só por escolha.
    id: 'heracross', name: 'Noite Estrelada · Heracross', mode: 'dark', fx: 'estrelada',
    pokemon: pokemon(214, ['bug', 'fighting']), ...logos('heracross', 4),
  },
  {
    // Majora's Mask nas cores do Darkrai shiny: a lua, o relógio e os três dias. É o de 9 de outubro, o aniversário do dev.
    id: 'darkrai', name: 'Darkrai Shiny', mode: 'dark', fx: 'tresdias',
    pokemon: pokemon(491, ['dark'], true), ...logos('darkraishiny', 1),
  },
  {
    // Dia dos Namorados (14/2 e 12/6): família de ratinhos, mordidas e corações.
    id: 'maushold', name: 'Dia dos Namorados · Maushold', mode: 'light', fx: 'namorados',
    pokemon: pokemon(925, ['normal']), ...logos('maushold', 2),
  },
  {
    id: 'delibird', name: 'Natal · Delibird', mode: 'light', fx: 'natal',
    pokemon: pokemon(225, ['ice', 'flying'], false, 'delibird'), ...logos('delibird'),
  },
  {
    id: 'scorbunny', name: 'Páscoa · Scorbunny', mode: 'light', fx: 'pascoa',
    pokemon: pokemon(813, ['fire'], false, 'scorbunny'), ...logos('scorbunny'),
  },
  {
    id: 'alcremie', name: 'Festa Junina · Alcremie', mode: 'light', fx: 'junina',
    pokemon: pokemon(869, ['fairy'], false, 'alcremie'), ...logos('alcremie'),
  },
  {
    // Outubro: o pano do Mimikyu no lugar da máscara de Pânico, e uma prateleira de locadora.
    id: 'mimikyu', name: 'Halloween · Mimikyu', mode: 'dark', fx: 'halloween',
    pokemon: pokemon(778, ['ghost', 'fairy']), ...logos('mimikyu'),
  },
  {
    // Março: Devoradores de Estrelas (Project Hail Mary). Na logo, a linha de Petrova sai do Sol e vira a cauda do Nickit.
    id: 'nickit', name: 'Devoradores de Estrelas · Nickit', mode: 'dark', fx: 'petrova',
    pokemon: pokemon(827, ['dark']), ...logos('nickit', 5),
  },
  {
    // Novembro: a noite que não escurece, com o chapéu e a bengala do Mr. Rime (Noites Brancas, de Dostoiévski).
    id: 'mr-rime', name: 'Noites Brancas · Mr. Rime', mode: 'light', fx: 'noites',
    pokemon: { ...pokemon(866, ['ice', 'psychic']), label: 'Mr. Rime' }, ...logos('mr-rime'),
  },
  {
    // Maio: o café de Antes que o Café Esfrie (Toshikazu Kawaguchi), com uma xícara no balcão para cada evolução da Eevee e os
    // três relógios na parede.
    id: 'eevee', name: 'Antes que o Café Esfrie · Eevee', mode: 'light', fx: 'cafe',
    pokemon: pokemon(133, ['normal']), ...logos('eevee', 1),
  },
].map((theme) => ({
  sprite: { pokeapiId: theme.pokemon.number, shiny: theme.pokemon.shiny },
  ...theme,
}));

/** URL do sprite de um tema, sempre pixel art; `base` é o endereço dos sprites da PokéAPI. */
export const themeSpriteUrl = ({ sprite }, base) => `${base}/pokemon/${sprite.shiny ? 'shiny/' : ''}${sprite.pokeapiId}.png`;

export const THEME_IDS = THEMES.map((theme) => theme.id);

/** Os grupos do seletor: o id é o `mode` do tema. */
export const THEME_GROUPS = [
  { id: 'light', label: 'Claros' },
  { id: 'dark', label: 'Escuros' },
];

export const MODE_LABELS = { light: 'modo claro', dark: 'modo escuro' };

/** Decoração animada do tema (ThemeFx), ou null no do Smeargle, só de cor. */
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

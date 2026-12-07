/*
  Os 19 temas, em um objeto só: id, nome, grupo (claro, escuro ou especial), modo (claro ou escuro), o Pokémon da
  prévia, o sprite e os arquivos de logo em public/. Os três especiais têm ainda `fx` (a decoração animada de
  ThemeFx); além da cor, mudam textura e enfeites (themes-personality.css).
  As cores moram em themes.css (a fonte única); a lista de ids se repete no script do <head> de index.html,
  que roda antes de qualquer módulo. O nome do arquivo de logo é a fonte da verdade: o Darkrai usa os de
  "darkraishiny". Todas saem das artes em design/logos-2026 pelo scripts/build-logos.mjs, que também gera as WebP
  (o formato usado) a partir dos PNG.
*/
export const DEFAULT_THEME = 'smeargle';

// Tamanhos exibidos das logos (os mesmos em todos os temas); a reduzida é um arquivo de cerca de 3x.
export const LOGO_SIZE = { width: 495, height: 96 };
export const REDUCED_LOGO_SIZE = { width: 377, height: 60 };

const logos = (file) => ({
  logo: { src: `/logo-${file}.webp`, src2x: `/logo-${file}@2x.webp`, ...LOGO_SIZE },
  reducedLogo: { src: `/logo-reduzida-${file}.webp`, ...REDUCED_LOGO_SIZE },
});

// `pokemon` é quem aparece na prévia do tema (Configurações → Aparência): número da Pokédex, tipos, se é shiny e o
// nome da espécie quando ele não é o id do tema (ninetales-shiny mostra "Ninetales").
// `label` substitui o nome quando ele não sai de um id (Ventos e Ondas mostra os três iniciais).
// `number` é null quando não há número na Pokédex (o Digimon do 1º de abril e os iniciais da geração 10).
const pokemon = (number, types, shiny = false, species = null) => ({ number, types, shiny, species });

/*
  Sprite do tema (prévia do seletor e onde mais aparecer o Pokémon do tema): um destes formatos, nunca um id solto
  no componente.
    { pokeapiId, shiny? }  pixel art da PokeAPI pelo número;
    { src, aspect? } | { srcs }   arquivos locais em public/sprites/temas/ (srcs: lado a lado; aspect: largura/altura
                           de uma imagem larga, como a dos três iniciais).
  Sem `sprite`, o tema usa o número do `pokemon` (abaixo, em THEMES).
*/
const LOCAL_SPRITES = '/sprites/temas';

export const THEMES = [
  {
    id: 'smeargle', name: 'Smeargle', group: 'light', pokemon: pokemon(235, ['normal']), ...logos('smeargle'),
  },
  {
    id: 'wailord', name: 'Wailord', group: 'light', pokemon: pokemon(321, ['water']), ...logos('wailord'),
  },
  {
    id: 'empoleon', name: 'Empoleon', group: 'light', pokemon: pokemon(395, ['water', 'steel']), ...logos('empoleon'),
  },
  {
    id: 'groudon', name: 'Groudon', group: 'dark', pokemon: pokemon(383, ['ground']), ...logos('groudon'),
  },
  {
    id: 'zoroark', name: 'Zoroark', group: 'dark', pokemon: pokemon(571, ['dark']), ...logos('zoroark'),
  },
  {
    id: 'chandelure', name: 'Chandelure', group: 'dark', pokemon: pokemon(609, ['ghost', 'fire']), ...logos('chandelure'),
  },
  {
    id: 'serperior', name: 'Serperior', group: 'light', pokemon: pokemon(497, ['grass']), ...logos('serperior'),
  },
  {
    id: 'pikachu', name: 'Pikachu', group: 'light', pokemon: pokemon(25, ['electric']), ...logos('pikachu'),
  },
  {
    id: 'sylveon', name: 'Sylveon', group: 'light', pokemon: pokemon(700, ['fairy']), ...logos('sylveon'),
  },
  {
    id: 'haxorus', name: 'Haxorus', group: 'dark', pokemon: pokemon(612, ['dragon']), ...logos('haxorus'),
  },
  {
    id: 'heracross', name: 'Heracross', group: 'dark', pokemon: pokemon(214, ['bug', 'fighting']), ...logos('heracross'),
  },
  {
    id: 'darkrai', name: 'Darkrai Shiny', group: 'dark', pokemon: pokemon(491, ['dark'], true), ...logos('darkraishiny'),
  },
  {
    id: 'aggron', name: 'Aggron', group: 'dark', pokemon: pokemon(306, ['steel', 'rock']), ...logos('aggron'),
  },
  {
    // O id tem hífen; os arquivos de logo, não (logo-ninetalesshiny.png).
    id: 'ninetales-shiny', name: 'Ninetales Shiny', group: 'dark', pokemon: pokemon(38, ['fire'], true, 'ninetales'), ...logos('ninetalesshiny'),
  },
  {
    id: 'staraptor', name: 'Staraptor', group: 'light', pokemon: pokemon(398, ['normal', 'flying']), ...logos('staraptor'),
  },
  {
    id: 'maushold', name: 'Maushold', group: 'light', pokemon: pokemon(925, ['normal']), ...logos('maushold'),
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
    id: 'ventos-ondas', name: 'Ventos e Ondas', group: 'especial', mode: 'light', fx: 'ondas',
    // Browt, Pombon e Gecqua são da geração 10 e ainda não estão na PokeAPI: arquivos locais, os três lado a lado.
    pokemon: { ...pokemon(null, ['grass', 'fire', 'water']), label: 'Browt · Pombon · Gecqua' },
    // Uma imagem só com os três iniciais (Browt, Pombon e Gecqua), recortada: 234 × 86.
    sprite: { src: `${LOCAL_SPRITES}/ventos-ondas.png`, aspect: 234 / 86 },
    ...logos('ventos-ondas'),
  },
].map((theme) => ({
  mode: theme.group,
  sprite: { pokeapiId: theme.pokemon.number, shiny: theme.pokemon.shiny },
  ...theme,
}));

/** URLs do sprite de um tema (uma ou mais), se é pixel art e a proporção (largura/altura) de cada imagem; `base` é o endereço dos sprites da PokeAPI. */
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

/** Decoração animada do tema (ThemeFx), ou null nos 16 temas só de cor. */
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

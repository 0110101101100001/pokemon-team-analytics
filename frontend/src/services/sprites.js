// Os sprites vêm do repositório PokeAPI/sprites pelo jsDelivr: a mesma árvore de arquivos, com CDN e cache de 7 dias
// (o raw.githubusercontent.com só guarda por 5 minutos). Sem dependências: dá para usar em testes e em qualquer tela.
export const SPRITES_BASE = 'https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites';
const RAW_SPRITES_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites';
const POKEMON = `${SPRITES_BASE}/pokemon`;

// Redimensionamento gratuito do wsrv.nl (na rede da Cloudflare, com cache de um ano): as artes de 475–512 px (~120 KB)
// chegam no tamanho em que aparecem, em WebP. Só imagens paradas; GIF fica como está.
const RESIZER = 'https://wsrv.nl/';
const RESIZABLE = /\.(png|jpe?g)$/i;

/**
 * A imagem reduzida para `width` px de largura (nunca ampliada), ou a própria URL se não der para reduzir. Quem usa
 * tenta a original logo depois, para o site não depender do serviço (originalImageUrl, useSpriteSource).
 */
export function resizedImageUrl(url, width) {
  if (!url || !RESIZABLE.test(url) || !/^https:\/\//.test(url)) return url;
  return `${RESIZER}?url=${url.slice('https://'.length)}&w=${width}&we&output=webp`;
}

/** A URL de antes de resizedImageUrl (ou a própria, se não passou pelo serviço). */
export function originalImageUrl(url) {
  if (!url?.startsWith(RESIZER)) return url;
  return `https://${new URL(url).searchParams.get('url')}`;
}

/** A imagem reduzida, a original e a do GitHub, nessa ordem de tentativa. */
export const resizedSources = (url, width) => [...new Set([resizedImageUrl(url, width), url, spriteRawUrl(url)].filter(Boolean))];

/** As URLs de sprite que a PokéAPI devolve apontam para o raw do GitHub; aqui passam a usar a CDN. */
export const spriteCdnUrl = (url) => (url?.startsWith(RAW_SPRITES_BASE) ? SPRITES_BASE + url.slice(RAW_SPRITES_BASE.length) : url);

/**
 * A mesma imagem direto do GitHub, ou null se a URL não é da CDN. O repositório passa do limite de 50 MB do jsDelivr:
 * um arquivo que a CDN ainda não tem em cache volta 403 ("Package size exceeded"), e só o raw entrega.
 */
export const spriteRawUrl = (url) => (url?.startsWith(SPRITES_BASE) ? RAW_SPRITES_BASE + url.slice(SPRITES_BASE.length) : null);

// O 2D animado é o de Black/White, que só existe até o fim da geração V. Depois dele, a PokéAPI completa com GIFs
// de fãs no mesmo estilo (quando não tem, a ficha cai no 2D parado).
export const LAST_GEN5_NUMBER = 649;

// GIFs de Black/White da PokéAPI com o Pokémon errado no arquivo, conferidos contra o gen5ani do Showdown:
// o 843 (Silicobra) é a Sandaconda. Esses números usam o próximo sprite da ordem.
const WRONG_GEN5_SPRITES = new Set([843]);
export const hasWrongGen5Sprite = (speciesNumber) => WRONG_GEN5_SPRITES.has(speciesNumber);

// Formas cujo animado de frente de Black/White vem com normal e shiny trocados na PokéAPI (conferido contra o
// Showdown e o HOME): Typhlosion de Hisui (o normal é roxo, o shiny azul). As costas e o 2D parado estão certos.
const SWAPPED_GEN5_FRONT = new Set([10233]);
export const hasSwappedGen5Front = (id) => SWAPPED_GEN5_FRONT.has(id);

/** Número da espécie de uma resposta de /pokemon (formas têm id próprio, acima de 10000), ou o próprio id. */
export const speciesNumberOf = (detail) => Number(detail.species?.url?.match(/\/(\d+)\/?$/)?.[1]) || detail.id;

/**
 * Ordem de tentativa do sprite grande da ficha, pelo estilo escolhido em Configurações → Preferências:
 * - '2d': o sprite pixelado dos jogos, parado;
 * - '2d-animated': o animado de Black/White (até o nº 649), com o 2D parado de reserva;
 * - '3d-animated': o animado do Showdown;
 * - 'static': a arte oficial.
 * Cada estilo tenta primeiro os do mesmo jeito e só depois os outros, para a ficha nunca ficar sem imagem. Cada sprite
 * vem pela CDN e, se ela recusar, pelo GitHub, antes de passar ao próximo estilo.
 * `detail` é a resposta de /pokemon/{id} da PokéAPI.
 * `female`: a fêmea dos Pokémon com diferença de gênero, só pelos campos `front_female` da API (a arte oficial não tem
 * fêmea; no estilo 'static' entra a do HOME). Sem nenhum desses campos, ou se todos falharem, fica o sprite de sempre.
 * `back`: o Pokémon de costas (campos `back_*`). Só a pixel art tem costas: a arte oficial e o HOME ficam de fora, e
 * os sprites de frente entram no fim, de reserva, para a ficha nunca ficar sem imagem.
 */
export function heroSpriteSources(detail, { shiny = false, style = '3d-animated', female = false, back = false } = {}) {
  const sprites = detail.sprites ?? {};
  if (back) {
    const backs = facingSources(detail, sprites, { shiny, style, female, facing: 'back' });
    return [...new Set([...backs, ...facingSources(detail, sprites, { shiny, style, female, facing: 'front' })])];
  }
  return facingSources(detail, sprites, { shiny, style, female, facing: 'front' });
}

// As fontes de um lado ('front' ou 'back'), na ordem do estilo; a fêmea tem as suas antes das de sempre.
function facingSources(detail, sprites, { shiny, style, female, facing }) {
  const isBack = facing === 'back';
  const number = speciesNumberOf(detail);
  const gen5Node = hasWrongGen5Sprite(number) ? null : sprites.versions?.['generation-v']?.['black-white']?.animated;
  if (female && hasFemaleSprite(detail)) {
    const other = sprites.other ?? {};
    const pick = (group) => spriteCdnUrl(shiny ? group?.[`${facing}_shiny_female`] : group?.[`${facing}_female`]);
    const flat2d = pick(sprites);
    const gen5 = pick(gen5Node);
    const showdown = pick(other.showdown);
    const home = pick(other.home);
    const order = {
      '2d': [flat2d, gen5, showdown, home],
      '2d-animated': [gen5, flat2d, showdown, home],
      '3d-animated': [showdown, home, flat2d],
      home: [home, showdown, flat2d],
      static: [home, showdown, flat2d],
    }[style] ?? [showdown, home, flat2d];
    const own = order.filter(Boolean).flatMap(heroUrls);
    return [...new Set([...own, ...facingSources(detail, sprites, { shiny, style, female: false, facing })])];
  }
  const other = sprites.other ?? {};
  const pick = (group) => spriteCdnUrl(shiny ? group?.[`${facing}_shiny`] : group?.[`${facing}_default`]);
  // Os arquivos de costas ficam em uma pasta back/ ao lado dos de frente (".../showdown/back/shiny/6.gif").
  const variant = `${isBack ? 'back/' : ''}${shiny ? 'shiny/' : ''}`;
  const { id } = detail;

  const flat2d = pick(sprites) ?? `${POKEMON}/${variant}${id}.png`;
  // Com os arquivos trocados, o shiny pede o "normal" e vice-versa.
  const gen5Shiny = !isBack && hasSwappedGen5Front(id) ? !shiny : shiny;
  const gen5Variant = `${isBack ? 'back/' : ''}${gen5Shiny ? 'shiny/' : ''}`;
  const gen5 = spriteCdnUrl(gen5Shiny ? gen5Node?.[`${facing}_shiny`] : gen5Node?.[`${facing}_default`])
    ?? (number <= LAST_GEN5_NUMBER ? `${POKEMON}/versions/generation-v/black-white/animated/${gen5Variant}${id}.gif` : null);
  const showdown = pick(other.showdown) ?? `${POKEMON}/other/showdown/${variant}${id}.gif`;
  const artwork = isBack ? null : pick(other['official-artwork']) ?? `${POKEMON}/other/official-artwork/${variant}${id}.png`;
  // O HOME só tem frente, como a arte oficial.
  const home = isBack ? null : pick(other.home) ?? `${POKEMON}/other/home/${variant}${id}.png`;

  const order = {
    '2d': [flat2d, gen5, showdown, artwork],
    '2d-animated': [gen5, flat2d, showdown, artwork],
    '3d-animated': [showdown, artwork, flat2d],
    home: [home, artwork, showdown, flat2d],
    static: [artwork, showdown, flat2d],
  }[style] ?? [showdown, artwork, flat2d];

  return [...new Set(order.filter(Boolean).flatMap(heroUrls))];
}

// O sprite da ficha ocupa até 84 px: a arte oficial e o HOME vêm reduzidos para 192 (telas de alta densidade).
const HERO_ART_WIDTH = 192;
const heroUrls = (url) => (isPixelSprite(url) ? [url, spriteRawUrl(url)].filter(Boolean) : resizedSources(url, HERO_ART_WIDTH));

/** Se a PokéAPI tem o sprite da fêmea (Pokémon com diferença visível entre os gêneros: Venusaur, Pikachu...). */
export const hasFemaleSprite = (detail) => Boolean(detail?.sprites?.front_female);

/** Arte oficial e HOME são imagens lisas; o resto é pixel art e cresce sem borrar. */
export const isPixelSprite = (url) => {
  const original = originalImageUrl(url);
  return !original.includes('/official-artwork/') && !original.includes('/other/home/');
};

// Imagens em download: a referência fica até terminar, para o navegador não descartar o pedido.
const inFlight = new Set();
const requested = new Set();

/**
 * Começa a baixar o sprite da ficha antes de ele aparecer. As URLs de heroSpriteSources só dependem do número,
 * então a do primeiro estilo é a mesma que a ficha vai pedir: quando ela renderizar, a imagem já está no cache
 * (ou a caminho). Uma vez por URL, e só a primeira opção.
 * `priority`: 'high' para o que vai aparecer agora; 'low' para o que pode aparecer (a outra cor, no botão Shiny, ou o
 * outro lado, no clique no sprite).
 */
export function preloadHeroSprite(id, { shiny = false, style = '3d-animated', back = false, priority = 'high' } = {}) {
  if (!Number.isInteger(id) || typeof Image === 'undefined') return null;
  const [url] = heroSpriteSources({ id }, { shiny, style, back });
  if (!url || requested.has(url)) return url ?? null;
  requested.add(url);
  const image = new Image();
  image.decoding = 'async';
  image.fetchPriority = priority;
  const done = () => inFlight.delete(image);
  image.onload = done;
  image.onerror = done;
  inFlight.add(image);
  image.src = url;
  return url;
}

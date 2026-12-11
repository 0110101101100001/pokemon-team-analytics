import { memo, useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Check } from 'lucide-react';
import { TypeStamp } from './PokemonTypeBadge';
import FavoriteButton from './FavoriteButton';
import CompareCardButton from './CompareCardButton';
import DexRegisterButton from './DexRegisterButton';
import { useGridSprite } from '../hooks/useGridSprite';
import { useSpriteSource } from '../hooks/useSpriteSource';
import { cachedSpriteBounds, measureSpriteBounds, spriteScale } from '../utils/spriteFit';
import { blobStyle } from '../utils/blob';
import { CardReference, CheckeredFlagIcon, KnightMaskIcon } from './BirthdayIcons';
import { BIRTHDAY_ID, CARD_REFS, RACE_NUMBER_ID } from '../theme/birthday';
import { useCardReferences } from '../hooks/useCardReferences';

// Tinta da segunda passada da impressão fora de registro (hover do card, index.css): o token do tipo no tema.
const risoStyles = new Map();
function risoStyleFor(type) {
  let style = risoStyles.get(type);
  if (!style) {
    style = { '--riso': `var(--type-${type})` };
    risoStyles.set(type, style);
  }
  return style;
}

// O React 18 não conhece fetchPriority: o atributo vai em minúsculas, como o HTML espera.
const PRIORITY_LOADING = { loading: 'eager', fetchpriority: 'high' };
const LAZY_LOADING = { loading: 'lazy' };

/**
 * Ref de um <img> da grade que cancela o download quando o card sai (a grade é virtualizada): sem isso, ao rolar rápido
 * o navegador segue baixando os sprites dos cards que já passaram, e os da tela esperam no fim da fila. É uma ref de
 * callback, e não um efeito, porque o StrictMode desmonta e remonta os efeitos e o <img> ficaria sem src.
 */
function useAbortingRef(imageRef) {
  return useCallback((node) => {
    const previous = imageRef.current;
    if (!node && previous && !previous.complete) previous.removeAttribute('src');
    imageRef.current = node;
  }, [imageRef]);
}

/**
 * Sprite da PokéAPI em 128px; se faltar (algumas formas não têm), um sinal de interrogação a tinta sobre a mancha.
 * `priority`: card visível na abertura, carregado sem esperar o lazy loading.
 */
function CardSprite({ src: requested, priority, pixel = true }) {
  const [src, onError] = useSpriteSource(requested);
  const abortingRef = useAbortingRef(useRef(null));
  if (!src) return <MissingSprite />;
  return (
    <img
      ref={abortingRef}
      src={src}
      alt=""
      width={128}
      height={128}
      {...(priority ? PRIORITY_LOADING : LAZY_LOADING)}
      decoding="async"
      onError={onError}
      className={`card-sprite h-24 w-24 object-contain sm:h-32 sm:w-32 ${pixel ? '[image-rendering:pixelated]' : ''}`}
    />
  );
}

const MissingSprite = () => <span aria-hidden="true" className="font-serif text-5xl font-bold text-ink/45">?</span>;

// Mancha do card: 80% da altura da área do sprite, proporção 1,1. A área tem 104px no celular, 150px do sm ao lg e
// 96px no desktop.
const PHONE_BLOB = { w: 91, h: 83 };
const TABLET_BLOB = { w: 132, h: 120 };
const DESKTOP_BLOB = { w: 85, h: 77 };

const TABLET_QUERY = '(min-width: 640px)';
const subscribeTablet = (onChange) => {
  const list = window.matchMedia(TABLET_QUERY);
  list.addEventListener('change', onChange);
  return () => list.removeEventListener('change', onChange);
};
const readTablet = () => window.matchMedia(TABLET_QUERY).matches;

/**
 * Sprite recortado nos pixels opacos e ampliado até ocupar a mancha (spriteFit.js), para todos ficarem grandes mesmo
 * quando a PokéAPI entrega o sprite com muita margem. O recorte é uma janela (overflow hidden) sobre a imagem original,
 * deslocada; a caixa de cada URL é medida uma vez por sessão. `blob`: a área onde o sprite tem de caber. Enquanto a
 * medida não sai a imagem fica invisível, e se o canvas não puder ler os pixels, o sprite aparece sem recorte.
 * `pixel`: pixel art (ampliada com pixels quadrados); a arte oficial e o HOME são suavizados. `fallback`: a imagem que
 * entra se `src` faltar (a pixel art, quando a forma não tem arte oficial ou HOME).
 */
export function FittedSprite({ src: requested, fallback = null, pixel = true, priority = false, blob = DESKTOP_BLOB }) {
  const [src, onError] = useSpriteSource(requested);
  const [box, setBox] = useState(() => cachedSpriteBounds(requested));
  const imageRef = useRef(null);
  const abortingRef = useAbortingRef(imageRef);
  const measure = () => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth) setBox(measureSpriteBounds(image));
  };
  useLayoutEffect(() => {
    if (box === undefined) measure();
  });

  if (!src) return fallback ? <FittedSprite src={fallback} priority={priority} blob={blob} /> : <MissingSprite />;
  if (box === null) return <CardSprite src={src} priority={priority} pixel={pixel} />;
  const scale = box ? spriteScale(box, blob) : 1;
  return (
    <span
      className="card-sprite relative block overflow-hidden"
      style={box ? { width: box.w * scale, height: box.h * scale } : { width: blob.h, height: blob.h }}
    >
      <img
        ref={abortingRef}
        src={src}
        alt=""
        crossOrigin="anonymous"
        {...(priority ? PRIORITY_LOADING : LAZY_LOADING)}
        decoding="async"
        onLoad={measure}
        onError={onError}
        className={`absolute max-w-none ${pixel ? '[image-rendering:pixelated]' : ''}`}
        style={box
          ? { left: -box.x * scale, top: -box.y * scale, width: box.width * scale, height: box.height * scale }
          : { inset: 0, width: '100%', height: '100%', opacity: 0 }}
      />
    </span>
  );
}

const displayName = (name) => name.replace(/-/g, ' ');

function PokemonCard({
  pokemon,
  id,
  number,
  types = [],
  index,
  priority = false,
  isSelected,
  registered = null,
  desktop = false,
  selecting = false,
  isFavorite = false,
  isCompared = false,
  compareFull = false,
  onSelect,
  onToggleFavorite,
  onToggleCompare,
  onToggleRegistered,
  pole = false,
}) {
  const gridSprite = useGridSprite();
  const name = displayName(pokemon);
  const tablet = useSyncExternalStore(subscribeTablet, readTablet, () => false);
  // Com o modo Pokédex ligado (`registered` booleano), quem não está registrado aparece a lápis.
  const sketched = registered === false;
  // Aniversário: o enfeite de referência deste Pokémon, se tiver (só o CSS do tema mostra).
  // Desligado na Aparência, o card fica como nos outros cards do tema.
  const refs = useCardReferences();
  const cardRef = refs ? CARD_REFS[id] : undefined;
  const compareDisabled = compareFull && !isCompared;

  return (
    <article
      data-selected={isSelected}
      data-sketched={sketched || undefined}
      data-card-index={index}
      // Aniversário (theme/birthday.js): o nº 16 do Leclerc no Pidgey, a bandeira da pole e a máscara do Cavaleiro no
      // Heracross. Só o CSS do tema os mostra.
      data-race-number={(refs && id === RACE_NUMBER_ID) || undefined}
      data-birthday-star={(refs && id === BIRTHDAY_ID) || undefined}
      className="print-card select-none p-2 sm:p-4 lg:p-3"
    >
      {refs && pole && <CheckeredFlagIcon className="pole-flag" />}
      {refs && id === BIRTHDAY_ID && <KnightMaskIcon className="star-mask" />}
      {/*
        O card inteiro abre a ficha por este botão, esticado sobre ele. Favorito e comparar ficam acima (z-20) como irmãos,
        e não dentro: controle interativo aninhado em outro é HTML inválido e confunde leitores de tela.
      */}
      <button
        type="button"
        onClick={() => onSelect(pokemon)}
        aria-pressed={isSelected}
        aria-label={`Abrir a ficha de ${name}${sketched ? ' (fora da sua dex)' : ''}`}
        // O foco por teclado aparece como contorno do card inteiro (.print-card:has(> button:focus-visible), index.css).
        className="absolute inset-0 z-10 cursor-pointer rounded-md focus:outline-none"
      />

      {/*
        Seleção para comparar no toque (modo ligado pela toolbar): uma caixa de 44px no canto, por cima do card.
        No resto do tempo o card só tem Nº, ♡, sprite, nome e tipos; a balança aparece no hover e no foco (.card-compare).
      */}
      {selecting && onToggleCompare && (
        <button
          type="button"
          role="checkbox"
          aria-checked={isCompared}
          aria-label={`Comparar ${name}`}
          disabled={compareDisabled}
          onClick={() => onToggleCompare(pokemon)}
          className="absolute left-0 top-0 z-30 flex h-11 w-11 cursor-pointer items-center justify-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--focus)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className={`flex h-6 w-6 items-center justify-center rounded-sm border-2 border-ink ${isCompared ? 'bg-accent-fill text-accent-on' : 'bg-surface'}`}>
            {isCompared && <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
          </span>
        </button>
      )}

      {/* Linha de cima com 40px: as áreas de toque dos botões (40 × 40) entram sem mudar a altura do card. */}
      <div className="-mx-1 -mt-1 flex h-11 items-center justify-between gap-1 pl-1.5 sm:-mx-1.5 sm:-mt-1.5 sm:h-10 lg:h-9">
        <span
          data-alt-number={cardRef?.number}
          data-alt-tone={cardRef?.tone}
          className={`card-number race-number-host whitespace-nowrap font-reading text-xs font-semibold text-ink-soft tabular-nums ${selecting ? 'invisible' : ''}`}>
          Nº {String(number).padStart(4, '0')}
        </span>
        <div className="flex items-center">
          {onToggleCompare && !selecting && (
            <CompareCardButton className="card-compare relative z-20 max-sm:hidden" name={pokemon} label={name} active={isCompared} full={compareFull} onToggle={onToggleCompare} />
          )}
          {onToggleFavorite && (
            <FavoriteButton className="relative z-20 max-sm:h-11 max-sm:w-11" name={pokemon} label={name} active={isFavorite} onToggle={onToggleFavorite} />
          )}
        </div>
      </div>

      {/*
        z-20 sobre o botão esticado do card, para o botão da dex ser clicável (o isolate da mancha prende o z-index aqui
        dentro); pointer-events-none deixa o clique no sprite passar para o botão que abre a ficha.
      */}
      <div
        data-mimic={cardRef?.mimic || undefined}
        className="illusion-sprite pointer-events-none relative isolate z-20 my-1 flex h-[104px] items-center justify-center sm:h-[150px] lg:my-0 lg:h-[96px]"
        style={risoStyleFor(types[0] ?? 'normal')}
      >
        <span aria-hidden="true" className="blob absolute -z-10 h-[80%] aspect-[1.1]" style={blobStyle(id ?? number, types[0])} />
        <FittedSprite {...gridSprite(id ?? number)} priority={priority} blob={desktop ? DESKTOP_BLOB : tablet ? TABLET_BLOB : PHONE_BLOB} />
        {cardRef && <CardReference entry={cardRef} />}
        {onToggleRegistered && registered !== null && (
          <DexRegisterButton
            className="pointer-events-auto absolute -bottom-1 -right-1.5"
            name={pokemon}
            label={name}
            active={registered}
            onToggle={onToggleRegistered}
          />
        )}
      </div>

      {/*
        Nomes longos de formas ("tauros paldea blaze breed"): no celular, até duas linhas com reticências; no tablet
        quebram entre palavras; no desktop, uma linha com reticências (o nome inteiro fica no rótulo do botão e na ficha).
      */}
      <h3 className="break-words text-center font-serif text-[15px] font-bold capitalize leading-tight text-ink max-sm:line-clamp-2 sm:text-xl sm:leading-snug lg:truncate lg:text-lg lg:leading-snug">
        {name}
      </h3>
      <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1 sm:mt-2.5 sm:gap-1.5 lg:mt-1 lg:gap-1">
        {types.map((type) => (
          <TypeStamp key={type} type={type} />
        ))}
      </div>
    </article>
  );
}

export default memo(PokemonCard);

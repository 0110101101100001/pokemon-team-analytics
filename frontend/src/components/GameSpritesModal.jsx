import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Repeat2, Sparkles, X } from 'lucide-react';
import { spriteGroups } from '../data/spriteGames';
import { trapFocus, useModalBehavior } from '../hooks/useModalBehavior';
import { processSprite } from '../utils/spriteImage';

// Espaço de cada sprite (igual em todas as caixas) e a margem interna: o sprite cabe em SLOT_PX - 2 × PAD_PX.
const SLOT_PX = 136;
const PAD_PX = 12;
const INNER_PX = SLOT_PX - 2 * PAD_PX;
const OTHERS = 'Outros';
const IMAGE_CLASS = { pixel: '[image-rendering:pixelated]', art: '[image-rendering:auto]' };

const prefersReducedMotion = () =>
  document.documentElement.classList.contains('reduce-motion')
  || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Tamanho de desenho de um sprite já recortado: a pixel art cresce pelo maior múltiplo inteiro que cabe (os pixels
 * ficam do mesmo tamanho; se nem 1× cabe, ela só encolhe); arte e renders 3D cabem em escala contínua.
 */
function drawSize(kind, width, height) {
  const fit = Math.min(INNER_PX / width, INNER_PX / height);
  const scale = kind === 'pixel' && fit >= 1 ? Math.floor(fit) : fit;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Primeiro quadro de um GIF como imagem parada (canvas), para movimento reduzido. Null até ficar pronto. */
function useFirstFrame(url, enabled, onError) {
  const [frame, setFrame] = useState(null);
  useEffect(() => {
    setFrame(null);
    if (!enabled || !url) return undefined;
    let active = true;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        canvas.getContext('2d').drawImage(image, 0, 0);
        if (active) setFrame(canvas.toDataURL());
      } catch (error) {
        console.warn('GIF sem leitura de pixels; ele aparece animado:', error);
        if (active) setFrame(url);
      }
    };
    image.onerror = () => active && onError();
    image.src = url;
    return () => { active = false; };
  }, [url, enabled, onError]);
  return frame;
}

/**
 * Sprite parado: recortado nos pixels opacos (e sem o fundo branco das Gerações 1 e 2, quando preciso), tentando a
 * CDN e depois o GitHub. Null enquanto processa.
 */
function useProcessedSprite(urls, removeWhite, onFail) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    let active = true;
    setResult(null);
    const attempt = (index) => {
      if (index >= urls.length) {
        if (active) onFail();
        return;
      }
      processSprite(urls[index], { removeWhite })
        .then((sprite) => active && setResult(sprite))
        .catch(() => attempt(index + 1));
    };
    attempt(0);
    return () => { active = false; };
  }, [urls, removeWhite, onFail]);
  return result;
}

/** Sprite parado, já recortado e escalado. Sem medidas (canvas bloqueado), apenas cabe no espaço. */
function StaticSprite({ entry, alt, onFail }) {
  const fail = useCallback(() => onFail(entry.id), [onFail, entry.id]);
  const sprite = useProcessedSprite(entry.urls, entry.whiteBackground, fail);
  if (!sprite) return null;
  const size = sprite.width ? drawSize(entry.kind, sprite.width, sprite.height) : { width: INNER_PX, height: INNER_PX };
  return (
    <img
      src={sprite.src}
      alt={alt}
      width={size.width}
      height={size.height}
      decoding="async"
      className={`object-contain object-bottom ${IMAGE_CLASS[entry.kind]}`}
      style={size}
    />
  );
}

/**
 * GIF: sem recorte em canvas, só cabe no espaço pela base. Com movimento reduzido mostra o quadro parado do jogo (ou
 * o primeiro quadro, congelado) e só anima no hover ou no foco.
 */
function AnimatedSprite({ entry, alt, reduceMotion, playing, onFail }) {
  const [attempt, setAttempt] = useState(0);
  const still = reduceMotion && !playing;
  const sources = still && entry.stillUrls ? entry.stillUrls : entry.urls;
  useEffect(() => setAttempt(0), [still]);
  const next = useCallback(() => {
    if (attempt + 1 < sources.length) setAttempt(attempt + 1);
    else onFail(entry.id);
  }, [attempt, sources.length, onFail, entry.id]);
  const freeze = still && !entry.stillUrls;
  const frame = useFirstFrame(sources[attempt], freeze, next);
  const src = freeze ? frame : sources[attempt];
  if (!src) return null;
  return (
    <img
      src={src}
      alt={alt}
      width={INNER_PX}
      height={INNER_PX}
      decoding="async"
      onError={next}
      className={`object-contain object-bottom ${IMAGE_CLASS[entry.kind]}`}
      style={{ width: INNER_PX, height: INNER_PX }}
    />
  );
}

/**
 * Um sprite no espaço fixo (igual em todas as caixas), centrado e apoiado na base, com o nome do jogo em até duas
 * linhas. Se nenhuma URL funcionar, a entrada avisa o pai e some.
 */
const SpriteSlot = memo(function SpriteSlot({ entry, alt, reduceMotion, onFail }) {
  const [playing, setPlaying] = useState(false);
  const play = reduceMotion && entry.animated ? {
    tabIndex: 0,
    'aria-label': `${alt}: passe o mouse ou foque para animar`,
    onPointerEnter: () => setPlaying(true),
    onPointerLeave: () => setPlaying(false),
    onFocus: () => setPlaying(true),
    onBlur: () => setPlaying(false),
  } : {};

  return (
    <figure className="flex flex-col items-center gap-1.5" style={{ width: SLOT_PX }}>
      <div
        {...play}
        className="flex items-end justify-center overflow-hidden rounded-sm bg-[color-mix(in_srgb,var(--ink)_7%,var(--surface))] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        style={{ width: SLOT_PX, height: SLOT_PX, padding: PAD_PX }}
      >
        {entry.animated
          ? <AnimatedSprite entry={entry} alt={alt} reduceMotion={reduceMotion} playing={playing} onFail={onFail} />
          : <StaticSprite entry={entry} alt={alt} onFail={onFail} />}
      </div>
      <figcaption className="line-clamp-2 h-[2lh] text-center font-reading text-xs leading-tight text-ink-soft">{entry.label}</figcaption>
    </figure>
  );
});

/**
 * Sprites por geração: os sprites de cada jogo que o /pokemon da forma aberta traz (nenhuma requisição à PokéAPI a
 * mais), agrupados por geração, com alternância de shiny e de costas (as artes não têm costas e somem). Abre por cima da ficha; Esc e clique fora fecham e o foco
 * volta ao botão que o abriu. `pokemonId` é o id da forma aberta: arquivo de outro Pokémon não aparece.
 */
function GameSpritesModal({ sprites, pokemonId, name, number, shiny = false, onToggleShiny, onClose }) {
  const closeRef = useRef(null);
  const dialogRef = useRef(null);
  // O shiny é o mesmo da ficha: alternar aqui alterna lá (e na linha e no card do Pokémon).
  const [back, setBack] = useState(false);
  const [failed, setFailed] = useState(() => new Set());
  useModalBehavior(onClose, closeRef);

  const reduceMotion = useMemo(prefersReducedMotion, []);
  const { groups: available, rejected } = useMemo(
    () => spriteGroups(sprites, { shiny, back, pokemonId, speciesNumber: number }),
    [sprites, shiny, back, pokemonId, number],
  );
  // Chave de cada sprite (e das falhas): a mesma entrada muda de arquivo com a cor e o lado.
  const variant = `${shiny ? 'shiny' : 'normal'}:${back ? 'back' : 'front'}`;
  useEffect(() => {
    if (rejected.length) console.warn('Sprites de outro Pokémon descartados:', rejected);
  }, [rejected]);
  const groups = useMemo(() => available
    .map((group) => ({ ...group, entries: group.entries.filter((entry) => !failed.has(`${variant}:${entry.id}`)) }))
    .filter((group) => group.entries.length > 0), [available, variant, failed]);
  const hasGames = groups.some((group) => group.label !== OTHERS);
  const markFailed = useCallback((id) => setFailed((current) => new Set(current).add(`${variant}:${id}`)), [variant]);
  const suffix = `${shiny ? ' shiny' : ''}${back ? ' de costas' : ''}`;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-scrim p-2 animate-fade-in motion-reduce:animate-none sm:p-4"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sprites-por-geracao"
        onKeyDown={(event) => trapFocus(event, dialogRef.current)}
        className="paper-card relative flex h-[min(92dvh,820px)] w-full max-w-5xl flex-col overflow-hidden font-reading shadow-panel"
      >
        <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-ink/15 px-4 py-3 sm:px-5">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-xs font-bold text-ink-soft">
              Nº {String(number).padStart(4, '0')} · <span className="capitalize">{name}</span>
            </p>
            <h2 id="sprites-por-geracao" className="font-serif text-xl font-black text-ink sm:text-2xl">Sprites</h2>
          </div>
          <button
            type="button"
            aria-pressed={shiny}
            onClick={onToggleShiny}
            className={`inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-sm border-[1.5px] px-3 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              shiny ? 'border-accent-text bg-accent/15 text-ink' : 'border-ink/60 text-ink hover:bg-ink/5'
            }`}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Shiny
          </button>
          <button
            type="button"
            aria-pressed={back}
            onClick={() => setBack((current) => !current)}
            className={`inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-sm border-[1.5px] px-3 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              back ? 'border-accent-text bg-accent/15 text-ink' : 'border-ink/60 text-ink hover:bg-ink/5'
            }`}
          >
            <Repeat2 className="h-4 w-4" aria-hidden="true" />
            De costas
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-sm border-[1.5px] border-ink/60 text-ink transition-colors hover:bg-ink/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="flex flex-wrap gap-4">
            {groups.map((group) => (
              <section key={group.label} aria-label={group.label} className="rounded-md border border-line p-3">
                <h3 className="mb-2 text-xs font-semibold text-ink-soft">{group.label}</h3>
                <div className="flex flex-wrap gap-3">
                  {group.entries.map((entry) => (
                    <SpriteSlot
                      key={`${variant}:${entry.id}`}
                      entry={entry}
                      alt={`${name} em ${entry.label}${suffix}`}
                      reduceMotion={reduceMotion}
                      onFail={markFailed}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
          {!hasGames && (
            <p role="status" className="mt-4 text-ink-soft">
              {back ? 'Sem sprites de costas para este Pokémon.' : 'Sem sprites de jogos para este Pokémon.'}
            </p>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default memo(GameSpritesModal);

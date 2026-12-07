import { memo, useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { DEFAULT_THEME, fxFor } from '../theme/themes';
import { useThemeFxEnabled } from '../theme/themeFxPreference';

/*
  Decorações animadas dos três temas especiais (campo `fx` de THEMES). Montado uma vez no layout raiz; nos 16 temas
  só de cor (ou com "Efeitos do tema" desligado) não renderiza nada.

  - Tudo aria-hidden e pointer-events: none, em absolute/fixed: nada muda o layout nem recebe clique.
  - As partes do header vão por portal para os encaixes do AppHeader ([data-fx-slot="inside"], atrás do conteúdo do
    papel, e [data-fx-slot="edge"], na borda de baixo), então acompanham o header grande e o compacto. A neve da página
    vai para o <body>, em uma camada fixa atrás do conteúdo (z-index -1): aparecem só nos vãos.
  - Animação só em CSS (theme-fx.css, transform e opacity). O JS só gera os elementos, com posições e atrasos
    sorteados por uma semente fixa, e refaz as quantidades no resize (ResizeObserver, 150 ms de espera).
  - Movimento reduzido (sistema ou "Reduzir animações" da conta): data-reduced na raiz; a neve e o vento
    nem são criados, e o resto fica parado.
*/

// Tema do <html> (o script do <head> e o controlador do tema o definem).
const subscribeTheme = (onChange) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
};
const readTheme = () => document.documentElement.dataset.theme || DEFAULT_THEME;

const REDUCE_QUERY = '(prefers-reduced-motion: reduce)';
function readReduced() {
  const system = typeof window.matchMedia === 'function' && window.matchMedia(REDUCE_QUERY).matches;
  return system || document.documentElement.classList.contains('reduce-motion');
}
function subscribeReduced(onChange) {
  const media = typeof window.matchMedia === 'function' ? window.matchMedia(REDUCE_QUERY) : null;
  media?.addEventListener?.('change', onChange);
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => {
    media?.removeEventListener?.('change', onChange);
    observer.disconnect();
  };
}

/** Sorteio com semente fixa (mulberry32): as mesmas posições a cada visita, sem pular entre renders. */
export function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (random, min, max) => min + random() * (max - min);

/** Largura da janela, refeita no resize com 150 ms de espera. */
function useViewportWidth() {
  const [width, setWidth] = useState(() => window.innerWidth);
  useEffect(() => {
    let timer = 0;
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => setWidth(window.innerWidth), 150);
    });
    observer.observe(document.documentElement);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);
  return width;
}

/** Os encaixes do header (o AppHeader monta antes deste componente, que vem depois dele no layout). */
function useSlots() {
  const [slots, setSlots] = useState({ inside: null, edge: null });
  useLayoutEffect(() => {
    setSlots({
      inside: document.querySelector('[data-fx-slot="inside"]'),
      edge: document.querySelector('[data-fx-slot="edge"]'),
    });
  }, []);
  return slots;
}

// ---------- Neve (natal) ----------

function Snow({ count, seed, className, size, opacity, duration, color }) {
  const flakes = useMemo(() => {
    const random = seeded(seed);
    return Array.from({ length: count }, (_, index) => {
      const fall = between(random, ...duration);
      return {
        key: index,
        left: `${between(random, 0, 100).toFixed(2)}%`,
        size: between(random, ...size).toFixed(1),
        opacity: between(random, ...opacity).toFixed(2),
        fall: `${fall.toFixed(2)}s`,
        // Atraso negativo: começam espalhados pela altura, não todos no topo.
        delay: `${(-random() * fall).toFixed(2)}s`,
        sway: `${between(random, 2, 4).toFixed(2)}s`,
        swayDelay: `${(-random() * 4).toFixed(2)}s`,
      };
    });
  }, [count, seed, size, opacity, duration]);
  return (
    <div className={`fx-snow ${className}`}>
      {flakes.map((flake) => (
        <span key={flake.key} className="fx-flake-fall" style={{ left: flake.left, animationDuration: flake.fall, animationDelay: flake.delay }}>
          <span className="fx-flake-sway" style={{ animationDuration: flake.sway, animationDelay: flake.swayDelay }}>
            <span
              className="fx-flake"
              style={{ width: `${flake.size}px`, height: `${flake.size}px`, opacity: flake.opacity, backgroundColor: color }}
            />
          </span>
        </span>
      ))}
    </div>
  );
}

const HEADER_SNOW = { size: [2, 5], opacity: [0.6, 0.95], duration: [5, 9] };
const PAGE_SNOW = { size: [3, 7], opacity: [0.5, 0.85], duration: [12, 22] };
const BULB_COLORS = ['#ffd84d', '#5fe08f', '#8fd8ff', '#ffffff'];
const BULB_PERIOD = 64;

function ChristmasLights({ width }) {
  // Só caídas inteiras: a última lâmpada nunca passa da borda da janela.
  const count = Math.max(1, Math.floor(width / BULB_PERIOD));
  return (
    <div className="fx-lights">
      {Array.from({ length: count }, (_, index) => (
        <span
          key={index}
          className={`fx-bulb fx-bulb-group-${index % 4}`}
          style={{ left: `${index * BULB_PERIOD + BULB_PERIOD / 2}px`, color: BULB_COLORS[index % BULB_COLORS.length] }}
        />
      ))}
    </div>
  );
}

// ---------- Ovos de Páscoa (pascoa) ----------

// `crowded`: no header compacto (desktop e tablet) a barra de gerações fica logo abaixo, e a metade de baixo destes
// ovos encostava nos rótulos das pontas (Kanto e Paldea): ali eles se escondem (theme-fx.css).
const EGGS = [
  { left: 7, rotate: -10, pattern: 'zigzag', delay: 0, crowded: true },
  { left: 22, rotate: 8, pattern: 'dots', delay: -2.1 },
  { left: 58, rotate: -4, pattern: 'stripes', delay: -4.3 },
  { left: 76, rotate: 12, pattern: 'zigzag', delay: -5.7 },
  { left: 92, rotate: -12, pattern: 'dots', delay: -6.6, crowded: true },
];
const MOBILE_EGGS = new Set([7, 58, 92]);

function EggPattern({ pattern, id }) {
  if (pattern === 'zigzag') return <path d="M1 12 L4 9 L7 12 L10 9 L13 12 L16 9 L17 10" fill="none" stroke="#f38fb9" strokeWidth="1.6" clipPath={`url(#${id})`} />;
  if (pattern === 'dots') {
    return (
      <g fill="#5fcfa6" clipPath={`url(#${id})`}>
        <circle cx="6" cy="10" r="1.6" /><circle cx="12" cy="10" r="1.6" /><circle cx="9" cy="15" r="1.6" /><circle cx="5" cy="17" r="1.3" /><circle cx="13" cy="17" r="1.3" />
      </g>
    );
  }
  return (
    <g stroke="#8ec9f5" strokeWidth="2" clipPath={`url(#${id})`}>
      <path d="M0 9 H18" /><path d="M0 14 H18" /><path d="M0 19 H18" />
    </g>
  );
}

function Eggs({ mobile }) {
  return EGGS.filter((egg) => !mobile || MOBILE_EGGS.has(egg.left)).map((egg) => {
    const id = `fx-egg-clip-${egg.left}`;
    return (
      <span key={egg.left} className="fx-egg" data-crowded={egg.crowded || undefined} style={{ left: `${egg.left}%`, '--egg-rotate': `${egg.rotate}deg`, animationDelay: `${egg.delay}s` }}>
        <svg width="18" height="24" viewBox="0 0 18 24">
          <defs>
            <clipPath id={id}><path d="M9 1C4.5 1 1.5 8 1.5 14.2 1.5 19.5 4.8 23 9 23s7.5-3.5 7.5-8.8C16.5 8 13.5 1 9 1z" /></clipPath>
          </defs>
          <path d="M9 1C4.5 1 1.5 8 1.5 14.2 1.5 19.5 4.8 23 9 23s7.5-3.5 7.5-8.8C16.5 8 13.5 1 9 1z" fill="#fff4d6" />
          <EggPattern pattern={egg.pattern} id={id} />
          <path d="M9 1C4.5 1 1.5 8 1.5 14.2 1.5 19.5 4.8 23 9 23s7.5-3.5 7.5-8.8C16.5 8 13.5 1 9 1z" fill="none" stroke="#8e2f1d" strokeWidth="1.5" />
        </svg>
      </span>
    );
  });
}

// ---------- Vento (ondas) ----------

function WindStreaks() {
  const streaks = useMemo(() => {
    const random = seeded(31);
    return Array.from({ length: 3 }, (_, index) => {
      const duration = between(random, 10, 14);
      return {
        key: index,
        top: `${between(random, 18, 78).toFixed(1)}%`,
        width: `${Math.round(between(random, 40, 90))}px`,
        duration: `${duration.toFixed(2)}s`,
        delay: `${(-random() * duration).toFixed(2)}s`,
      };
    });
  }, []);
  return streaks.map((streak) => (
    <span
      key={streak.key}
      className="fx-wind"
      style={{ top: streak.top, width: streak.width, animationDuration: streak.duration, animationDelay: streak.delay }}
    />
  ));
}

// ---------- Montagem por tema ----------

/**
 * O que cada decoração monta, sem DOM: { inside, edge, page } (atrás do conteúdo do header, na borda de baixo dele e
 * na camada fixa da página). Puro, para os testes.
 */
export function fxParts(fx, { width, reduced }) {
  const mobile = width < 640;
  const inside = [];
  const edge = [];
  let page = null;

  if (fx === 'natal') {
    edge.push(<ChristmasLights key="lights" width={width} />);
    if (!reduced) {
      inside.push(<Snow key="snow" className="fx-snow-header" count={mobile ? 7 : 14} seed={11} color="#ffffff" {...HEADER_SNOW} />);
      page = <Snow className="fx-snow-page" count={mobile ? 14 : 28} seed={23} color="#b9cde3" {...PAGE_SNOW} />;
    }
  } else if (fx === 'pascoa') {
    edge.push(<Eggs key="eggs" mobile={mobile} />);
  } else if (fx === 'ondas') {
    edge.push(
      <span key="waves" className="fx-waves">
        <span className="fx-wave fx-wave-back" />
        <span className="fx-wave fx-wave-front" />
      </span>,
    );
    if (!reduced) inside.push(<WindStreaks key="wind" />);
  }

  return { inside, edge, page };
}

function FxParts({ fx, slots, width, reduced }) {
  const { inside, edge, page } = fxParts(fx, { width, reduced });

  const root = (children) => (
    <div aria-hidden="true" className={`fx-root fx-${fx}`} data-fx={fx} data-reduced={reduced || undefined}>
      {children}
    </div>
  );

  return (
    <>
      {slots.inside && inside.length > 0 && createPortal(root(inside), slots.inside)}
      {slots.edge && edge.length > 0 && createPortal(root(edge), slots.edge)}
      {page && createPortal(<div aria-hidden="true" className="fx-root fx-page" data-fx={fx} data-reduced={reduced || undefined}>{page}</div>, document.body)}
    </>
  );
}

function ThemeFx() {
  const theme = useSyncExternalStore(subscribeTheme, readTheme);
  const enabled = useThemeFxEnabled();
  const reduced = useSyncExternalStore(subscribeReduced, readReduced);
  const width = useViewportWidth();
  const slots = useSlots();
  const fx = enabled ? fxFor(theme) : null;

  // A onda substitui a borda rasgada do header só enquanto a decoração está montada.
  useEffect(() => {
    if (fx !== 'ondas') return undefined;
    document.documentElement.dataset.fxEdge = fx;
    return () => { delete document.documentElement.dataset.fxEdge; };
  }, [fx]);

  if (!fx) return null;
  return <FxParts fx={fx} slots={slots} width={width} reduced={reduced} />;
}

export default memo(ThemeFx);

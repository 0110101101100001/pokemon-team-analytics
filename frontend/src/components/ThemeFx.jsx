import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { fxFor, partyThemeFor } from '../theme/themes';
import { useActiveTheme } from '../theme/activeTheme';
import { useThemeFxEnabled } from '../theme/themeFxPreference';
import { useInfraredVision } from '../theme/petrova';
import { THEME_SOUNDS, useThemeSound } from '../theme/themeSound';
import { prefersReducedMotion } from '../utils/motion';

/*
  Decorações animadas dos quatorze temas especiais (campo `fx` de THEMES). Montado uma vez no layout raiz; nos 8 temas
  só de cor (ou com "Efeitos do tema" desligado) não renderiza nada.

  - Tudo aria-hidden e pointer-events: none, em absolute/fixed: nada muda o layout nem recebe clique.
  - As partes do header vão por portal para os encaixes do AppHeader ([data-fx-slot="inside"], atrás do conteúdo do
    papel, e [data-fx-slot="edge"], na borda de baixo), então acompanham o header grande e o compacto. A neve da página
    vai para o <body>, em uma camada fixa atrás do conteúdo (z-index -1): aparecem só nos vãos.
  - Animação só em CSS (theme-fx.css, transform e opacity). O JS só gera os elementos, com posições e atrasos
    sorteados por uma semente fixa, e refaz as quantidades no resize (ResizeObserver, 150 ms de espera).
  - Movimento reduzido (sistema ou "Reduzir animações" da conta): data-reduced na raiz; o que cai (neve, confete,
    folhas) e o vento nem são criados, e o resto fica parado.
*/

/**
 * Aparelho fraco (até 4 núcleos ou até 4 GB de memória, quando o navegador informa) ou economia de dados ligada:
 * as partículas caem pela metade. Lido uma vez; não muda durante a visita.
 */
export function isLiteDevice(nav = typeof navigator === 'undefined' ? undefined : navigator) {
  if (!nav) return false;
  if (nav.connection?.saveData) return true;
  if (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4) return true;
  return Boolean(nav.deviceMemory && nav.deviceMemory <= 4);
}
const LITE = isLiteDevice();

const REDUCE_QUERY = '(prefers-reduced-motion: reduce)';
const readReduced = prefersReducedMotion;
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

// ---------- Queda (neve, confete, folhas e pétalas) ----------

const SNOW_SWAY = { width: 12, time: [2, 4] };
const WIDE_SWAY = { width: 18, time: [2.5, 4.5] };

/**
 * Posição, queda e balanço de uma peça que cai, como variáveis do .fx-piece (theme-fx.css): a queda anima `translate`
 * e o balanço anima `transform`, no mesmo elemento. Atraso negativo: começam espalhadas pela altura, não no topo.
 */
function dropStyle(random, duration, sway) {
  const fall = between(random, ...duration);
  return {
    left: `${between(random, 0, 100).toFixed(2)}%`,
    '--fall': `${fall.toFixed(2)}s`,
    '--fall-delay': `${(-random() * fall).toFixed(2)}s`,
    '--sway': `${sway.width}px`,
    '--sway-time': `${between(random, ...sway.time).toFixed(2)}s`,
    '--sway-delay': `${(-random() * 4).toFixed(2)}s`,
  };
}

// ---------- Neve (natal) ----------

/** Neve: um elemento por floco, que cai e balança ao mesmo tempo (duas animações nele, sem camadas aninhadas). */
function Snow({ count, seed, className, size, opacity, duration, color }) {
  const flakes = useMemo(() => {
    const random = seeded(seed);
    return Array.from({ length: count }, (_, index) => {
      const flake = between(random, ...size).toFixed(1);
      return {
        key: index,
        style: {
          ...dropStyle(random, duration, SNOW_SWAY),
          width: `${flake}px`,
          height: `${flake}px`,
          opacity: between(random, ...opacity).toFixed(2),
          backgroundColor: color,
        },
      };
    });
  }, [count, seed, size, opacity, duration, color]);
  return (
    <div className={`fx-snow ${className}`}>
      {flakes.map((flake) => <span key={flake.key} className="fx-piece fx-flake" style={flake.style} />)}
    </div>
  );
}

const HEADER_SNOW = { size: [2, 5], opacity: [0.6, 0.95], duration: [5, 9] };
const PAGE_SNOW = { size: [3, 7], opacity: [0.5, 0.85], duration: [12, 22] };
const BULB_COLORS = ['#ffd84d', '#5fe08f', '#8fd8ff', '#ffffff'];
const BULB_PERIOD = 64;

/**
 * Pisca-pisca em 4 grupos que piscam defasados: quem anima é o grupo (a lâmpada e o brilho em camadas separadas),
 * não cada lâmpada, então são 8 animações para a fileira inteira, não duas por lâmpada.
 */
function ChristmasLights({ width }) {
  // Só caídas inteiras: a última lâmpada nunca passa da borda da janela.
  const count = Math.max(1, Math.floor(width / BULB_PERIOD));
  const groups = [0, 1, 2, 3].map((group) => (
    Array.from({ length: count }, (_, index) => index).filter((index) => index % 4 === group)
  ));
  const place = (index) => ({ left: `${index * BULB_PERIOD + BULB_PERIOD / 2}px`, color: BULB_COLORS[index % BULB_COLORS.length] });
  return (
    <div className="fx-lights">
      {groups.map((bulbs, group) => (
        <span key={group} className={`fx-bulb-set fx-bulb-group-${group}`}>
          <span className="fx-glow-group">
            {bulbs.map((index) => <span key={index} className="fx-bulb-glow" style={place(index)} />)}
          </span>
          <span className="fx-bulb-row">
            {bulbs.map((index) => <span key={index} className="fx-bulb" style={place(index)} />)}
          </span>
        </span>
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

// ---------- Queda genérica (confete junino e folhas de Halloween) ----------

/**
 * Peças caindo que também giram: duas camadas por peça, a de fora cai e balança, a de dentro gira (e o confete ainda
 * vira no ar, na mesma camada). `piece(random, index)` devolve a classe, o estilo e o conteúdo da camada de dentro.
 */
function Falling({ count, seed, className, duration, spin, piece }) {
  const pieces = useMemo(() => {
    const random = seeded(seed);
    return Array.from({ length: count }, (_, index) => {
      const outer = dropStyle(random, duration, WIDE_SWAY);
      const turn = between(random, ...spin);
      const inner = piece(random, index);
      return {
        key: index,
        outer,
        inner: {
          ...inner,
          style: {
            ...inner.style,
            '--spin': `${turn.toFixed(2)}s`,
            '--spin-delay': `${(-random() * turn).toFixed(2)}s`,
            // Sentidos alternados: metade gira ao contrário.
            '--spin-dir': index % 2 === 1 ? 'reverse' : 'normal',
          },
        },
      };
    });
  }, [count, seed, duration, spin, piece]);
  return (
    <div className={`fx-snow ${className}`}>
      {pieces.map((item) => (
        <span key={item.key} className="fx-piece" style={item.outer}>
          <span className={`fx-piece-spin ${item.inner.className ?? ''}`} style={item.inner.style}>
            {item.inner.content}
          </span>
        </span>
      ))}
    </div>
  );
}

// ---------- Festa Junina (junina) ----------

const JUNINA_COLORS = ['#e63946', '#f6c445', '#2a9d8f', '#e86fa6', '#4e7fd1', '#f4a261'];
// Varal: caídas de 120px com ~10px de flecha (curva quadrática de (0,1) a (120,1), controle em (60,21)).
const BUNTING_PERIOD = 120;
const FLAGS_PER_SAG = [0.2, 0.4, 0.6, 0.8];
const sagY = (t) => 1 + 40 * t * (1 - t);

function Bunting({ width }) {
  // Só caídas inteiras, como as luzes do Natal: a última bandeirinha nunca passa da janela.
  const sags = Math.max(1, Math.floor(width / BUNTING_PERIOD));
  const flags = useMemo(() => {
    const random = seeded(41);
    return Array.from({ length: sags * FLAGS_PER_SAG.length }, (_, index) => {
      const sag = Math.floor(index / FLAGS_PER_SAG.length);
      const t = FLAGS_PER_SAG[index % FLAGS_PER_SAG.length];
      const duration = between(random, 2.5, 4);
      return {
        key: index,
        left: sag * BUNTING_PERIOD + BUNTING_PERIOD * t - 7,
        top: sagY(t),
        color: JUNINA_COLORS[index % JUNINA_COLORS.length],
        duration: `${duration.toFixed(2)}s`,
        delay: `${(-random() * duration).toFixed(2)}s`,
      };
    });
  }, [sags]);
  return (
    <div className="fx-bunting" style={{ width: `${sags * BUNTING_PERIOD}px` }}>
      {flags.map((flag) => (
        <span
          key={flag.key}
          className="fx-flag"
          style={{ left: `${flag.left}px`, top: `${flag.top.toFixed(1)}px`, color: flag.color, animationDuration: flag.duration, animationDelay: flag.delay }}
        />
      ))}
    </div>
  );
}

const confettiPiece = (random, index) => ({
  className: 'fx-confetti',
  style: { opacity: 0.9, backgroundColor: JUNINA_COLORS[index % JUNINA_COLORS.length] },
});
const CONFETTI_HEADER = { duration: [6, 10], spin: [2, 4] };
const CONFETTI_PAGE = { duration: [10, 18], spin: [3, 6] };

// ---------- Halloween (halloween) ----------

const LEAF_COLORS = ['#ff5a26', '#e63b1e', '#ff8a3d', '#c92e1a'];
// Folha pontuda com o talo, a mesma silhueta das folhas da logo.
const LEAF_PATH = 'M6 0C10.5 3.5 11 9.5 6 15.5 1 9.5 1.5 3.5 6 0z';

const leafPiece = (random, index) => {
  const size = between(random, 10, 18);
  return {
    style: { opacity: between(random, 0.6, 0.9).toFixed(2) },
    content: (
      <svg className="fx-leaf" width={(size * 0.75).toFixed(1)} height={size.toFixed(1)} viewBox="0 0 12 18">
        <path d={LEAF_PATH} fill={LEAF_COLORS[index % LEAF_COLORS.length]} />
        <path d="M6 15.5V18" stroke={LEAF_COLORS[index % LEAF_COLORS.length]} strokeWidth="1.2" />
      </svg>
    ),
  };
};
const LEAVES_HEADER = { duration: [9, 14], spin: [4, 8] };
const LEAVES_PAGE = { duration: [12, 18], spin: [4, 8] };

/*
  Raízes penduradas na borda do header: posição (% da largura), comprimento e galhinhos (y de saída e lado).
  Entre a borda e os controles da barra de filtros há uns 25px: com mais que 22px a raiz encostava em "Nacional",
  "Geração" e "Ordenar" (o brief pedia 26–44px).
*/
const ROOTS = [
  { left: 10, length: 18, twigs: [{ y: 7, side: -1 }], duration: 7.4, delay: -1.2 },
  { left: 47, length: 15, twigs: [{ y: 6, side: 1 }], duration: 8.6, delay: -4.1 },
  { left: 88, length: 22, twigs: [{ y: 6, side: 1 }, { y: 13, side: -1 }], duration: 8.1, delay: -2.7 },
];
// No celular a borda fica logo abaixo dos botões da barra e logo acima dos da página: só a raiz da direita, com 12px.
const MOBILE_ROOT = { left: 88, length: 12, twigs: [{ y: 5, side: 1 }], duration: 8.1, delay: -2.7 };

function Root({ root }) {
  const { length, twigs } = root;
  return (
    <span className="fx-root-hang" style={{ left: `${root.left}%`, animationDuration: `${root.duration}s`, animationDelay: `${root.delay}s` }}>
      <svg width="16" height={length} viewBox={`0 0 16 ${length}`}>
        <g fill="none" stroke="#e4dfd6" strokeWidth="2.5" strokeLinecap="round">
          <path d={`M8 0 C7 ${length * 0.4} 9.5 ${length * 0.7} 8 ${length - 1.5}`} />
          {twigs.map((twig) => (
            <path key={twig.y} d={`M8 ${twig.y} q${twig.side * 3} 1.5 ${twig.side * 5} 4.5`} strokeWidth="1.6" />
          ))}
        </g>
        {/* Faixa preta de casca no meio. */}
        <path d={`M6.6 ${length * 0.48} h3 v2.4 h-3z`} fill="#120e14" />
      </svg>
    </span>
  );
}

// Olhos no escuro: um par à esquerda da logo e outro à direita do menu, cada um com seu ritmo de piscada. No celular
// fica só o da esquerda: à direita, o cartão da conta encosta na borda da tela.
const EYE_PAIRS = [
  { side: 'left', duration: 6.2, delay: -1.5 },
  { side: 'right', duration: 8.4, delay: -5.2 },
];

function EyePair({ pair }) {
  return (
    <span className={`fx-eyes fx-eyes-${pair.side}`}>
      {[0, 1].map((eye) => (
        <span key={eye} className="fx-eye" style={{ animationDuration: `${pair.duration}s`, animationDelay: `${pair.delay}s` }} />
      ))}
    </span>
  );
}

// Fogos-fátuos: só de 1024px para cima, atrás do conteúdo da página.
const WISPS = [
  { left: 6, top: 38, duration: 7.5, delay: -2 },
  { left: 94, top: 62, duration: 9.5, delay: -5 },
  { left: 52, top: 84, duration: 6.5, delay: -3.4 },
];

// ---------- Verão (verao) ----------

// Gaivotas: dois "v" brancos atravessando o header da direita para a esquerda (só de 1024px para cima).
const GULLS = [
  { top: 22, size: 13, duration: 21, delay: -6, bob: 2.6 },
  { top: 48, size: 10, duration: 25, delay: -17, bob: 3.1 },
];

function Gull({ gull }) {
  return (
    <span className="fx-gull" style={{ top: `${gull.top}%`, animationDuration: `${gull.duration}s`, animationDelay: `${gull.delay}s` }}>
      <span className="fx-gull-bob" style={{ animationDuration: `${gull.bob}s` }}>
        <svg width={gull.size} height={gull.size * 0.45} viewBox="0 0 14 6">
          <path d="M1 2 Q4 0 7 4.5 Q10 0 13 2" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </span>
    </span>
  );
}

const TAIL_MIN_GAP = 56;
const TAIL_MARGIN = 12;

/**
 * Vãos livres na linha do header (entre a borda, a logo, o menu e os botões), em px a partir da esquerda do encaixe.
 * Só os vãos com espaço para a cauda, longe da logo e do menu.
 */
function freeSpans(slot) {
  const bar = slot.getBoundingClientRect();
  // Os itens do menu, não a faixa dele (que estica até os botões). No header compacto, a busca sobe para esta linha.
  const blocks = [
    ...slot.parentElement.querySelectorAll('.header-brand, .header-nav :is(a, button), .header-actions, .fx-petrova-sun, .fx-petrova-planet'),
    ...document.querySelectorAll('.app-header[data-collapsed] [data-toolbar-search]'),
  ]
    .map((node) => node.getBoundingClientRect())
    .filter((box) => box.width > 0)
    .map((box) => [box.left - bar.left - TAIL_MARGIN, box.right - bar.left + TAIL_MARGIN])
    .sort((a, b) => a[0] - b[0]);
  const spans = [];
  let cursor = 0;
  for (const [start, end] of blocks) {
    if (start - cursor >= TAIL_MIN_GAP) spans.push([cursor, start]);
    cursor = Math.max(cursor, end);
  }
  if (bar.width - cursor >= TAIL_MIN_GAP) spans.push([cursor, bar.width]);
  return spans;
}

/**
 * Uma cauda que espia (a baleia do Verão, a raposa de março, o chapéu de novembro): um elemento só. A cada volta espera
 * `wait` segundos, sobe da borda do header em um vão livre sorteado e se esconde. Sem vão livre (header estreito), a volta
 * passa em branco. `den`: a classe da janela de onde ela sai, para quem não está no encaixe de dentro, que já corta.
 */
function PeekingTail({ className = '', den, seed, wait, onto, children }) {
  const [cycle, setCycle] = useState(() => ({ key: 0, left: null, wait: 1 }));
  const random = useMemo(() => seeded(seed), [seed]);
  const next = (event) => {
    if (event.target !== event.currentTarget) return;
    const slot = event.currentTarget.closest('[data-fx-slot]');
    const spans = slot ? freeSpans(slot) : [];
    const span = spans.length ? spans[Math.floor(random() * spans.length)] : null;
    const spot = span ? Math.round(span[0] + TAIL_MIN_GAP / 2 + random() * (span[1] - span[0] - TAIL_MIN_GAP)) : null;
    // `onto` (seletor): a peça do encaixe em cima da qual ela sobe, sempre que essa peça estiver em um vão livre.
    const box = onto && slot?.querySelector(onto)?.getBoundingClientRect();
    const target = box ? Math.round(box.left + box.width / 2 - slot.getBoundingClientRect().left) : null;
    const landed = target !== null && spans.some(([start, end]) => target - TAIL_MIN_GAP / 3 >= start && target + TAIL_MIN_GAP / 3 <= end);
    setCycle((current) => ({
      key: current.key + 1,
      left: landed ? target : spot,
      wait: between(random, ...wait),
    }));
  };
  const left = `${cycle.left ?? 0}px`;
  const tail = (
    <span
      key={cycle.key}
      className={`fx-tail ${className}`}
      data-hidden={cycle.left === null || undefined}
      style={{ left: den ? '50%' : left, '--tail-wait': `${cycle.wait.toFixed(2)}s` }}
      onAnimationEnd={next}
    >
      {children}
    </span>
  );
  // Com a chave da volta, a janela nasce no lugar novo em vez de se deslocar até ele.
  return den ? <span key={cycle.key} className={`fx-den ${den}`} style={{ left }}>{tail}</span> : tail;
}

// A volta inteira (espera + 2,8s de animação) fica entre 12 e 18s.
const WHALE_WAIT = [9.2, 15.2];

/** Cauda de baleia: sobe da onda, fica 1s e mergulha, com três gotinhas. */
function WhaleTail() {
  return (
    <PeekingTail seed={97} wait={WHALE_WAIT}>
      <svg width="40" height="30" viewBox="0 0 40 30">
        <path d="M20 30 L18.4 15 C12 15 5 10 1 2 C8 6 14 7 20 10 C26 7 32 6 39 2 C35 10 28 15 21.6 15 Z" fill="#0a3550" />
      </svg>
      {[0, 1, 2].map((drop) => <span key={drop} className={`fx-drop fx-drop-${drop}`} />)}
    </PeekingTail>
  );
}

// ---------- Pokémon Day (gameboy) ----------

/* Filtro de 4 tons do Game Boy: luminância e depois um degrau por tom (#0f380f, #306230, #8bac0f, #9bbc0f). */
function GameBoyFilter() {
  return (
    <svg className="fx-gb-defs" width="0" height="0" focusable="false">
      <filter id="gb4" colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values="0.299 0.587 0.114 0 0 0.299 0.587 0.114 0 0 0.299 0.587 0.114 0 0 0 0 0 1 0" />
        <feComponentTransfer>
          <feFuncR type="discrete" tableValues="0.059 0.188 0.545 0.608" />
          <feFuncG type="discrete" tableValues="0.220 0.384 0.675 0.737" />
          <feFuncB type="discrete" tableValues="0.059 0.188 0.059 0.059" />
        </feComponentTransfer>
      </filter>
    </svg>
  );
}

const GB_BOOT_KEY = 'smearglepedia-gb-boot';
const GB_BOOT_MS = 900;

// ---------- Primavera (primavera) ----------

const PETAL_COLORS = ['#f49ac1', '#ffffff', '#ffd23f'];
// Pétala: elipse de 6 × 4px; a branca leva um fio de folha para aparecer no fundo claro.
const petalPiece = (random, index) => {
  const color = PETAL_COLORS[index % PETAL_COLORS.length];
  return {
    className: 'fx-petal',
    style: { opacity: between(random, 0.75, 0.95).toFixed(2), backgroundColor: color, borderColor: color === '#ffffff' ? '#cfe3bd' : color },
  };
};
const PETALS = { duration: [10, 18], spin: [3, 6] };

// Flores na borda de baixo do header: abrem (escalonadas) ao ativar o tema e depois balançam.
const FLOWERS = [
  { left: 8, size: 16, sway: 4.6 },
  { left: 27, size: 20, sway: 5.4 },
  { left: 55, size: 14, sway: 4.2 },
  { left: 74, size: 18, sway: 5.8 },
  { left: 93, size: 16, sway: 5.0 },
];
const MOBILE_FLOWERS = new Set([8, 55, 93]);

function Flowers({ mobile }) {
  return FLOWERS.filter((flower) => !mobile || MOBILE_FLOWERS.has(flower.left)).map((flower, index) => (
    <span key={flower.left} className="fx-flower" style={{ left: `${flower.left}%`, animationDelay: `${index * 120}ms` }}>
      <span className="fx-flower-sway" style={{ animationDuration: `${flower.sway}s`, animationDelay: `${-index * 0.9}s` }}>
        <svg width={flower.size} height={flower.size} viewBox="-10 -10 20 20">
          {[0, 72, 144, 216, 288].map((angle) => (
            <ellipse key={angle} cx="0" cy="-5" rx="3.6" ry="4.6" fill="#f49ac1" stroke="#d9467e" strokeWidth="0.6" transform={`rotate(${angle})`} />
          ))}
          <circle r="2.6" fill="#ffd23f" />
        </svg>
      </span>
    </span>
  ));
}

// ---------- 1º de abril (ilusao) ----------

const TREMOR_MS = 300;

/** Neblina: duas manchas grandes e borradas, vermelho e teal, derivando devagar atrás do conteúdo. */
function Fog() {
  return (
    <>
      <span className="fx-fog fx-fog-red" />
      <span className="fx-fog fx-fog-teal" />
    </>
  );
}

// ---------- Aniversário (aniversario) ----------

/**
 * Partículas de luz (subindo) ou poeira (caindo): um elemento por grão, em um trajeto só (sobe ou desce com deriva
 * lateral e opacidade no próprio keyframe), para caber no orçamento de animação.
 */
function Motes({ count, seed, kind, duration }) {
  const motes = useMemo(() => {
    const random = seeded(seed);
    return Array.from({ length: count }, (_, index) => {
      const time = between(random, ...duration);
      const size = kind === 'dust' ? between(random, 1, 2) : between(random, 2, 4);
      return {
        key: index,
        left: `${between(random, 0, 100).toFixed(2)}%`,
        size: `${size.toFixed(1)}px`,
        drift: `${Math.round(between(random, -30, 30))}px`,
        time: `${time.toFixed(2)}s`,
        delay: `${(-random() * time).toFixed(2)}s`,
      };
    });
  }, [count, seed, kind, duration]);
  return motes.map((mote) => (
    <span
      key={mote.key}
      className={{ light: 'fx-mote', dust: 'fx-dust', lumafly: 'fx-mote fx-lumafly', astrophage: 'fx-mote fx-astrophage' }[kind]}
      style={{ left: mote.left, width: mote.size, height: mote.size, '--drift': mote.drift, animationDuration: mote.time, animationDelay: mote.delay }}
    />
  ));
}
const LIGHT_TIME = [20, 35];
const DUST_TIME = [25, 40];

const RIBBON_MS = 6000;

/**
 * Só no dia de festa: um enfeite desce logo abaixo do header por 6s e sobe (a fileira de corações nos Dias dos
 * Namorados). Uma vez por sessão, fixo (não empurra a página). Com movimento
 * reduzido, aparece parado e some sem animação.
 */
function PartyBanner({ reduced, storageKey, children }) {
  // Só lê aqui (a inicialização pode rodar duas vezes); a marca de "já vista" é gravada no efeito.
  const [show, setShow] = useState(() => {
    try {
      return window.sessionStorage.getItem(storageKey) !== '1';
    } catch {
      return true; // Sem sessionStorage, a faixa aparece a cada carregamento.
    }
  });
  useEffect(() => {
    if (!show) return undefined;
    try {
      window.sessionStorage.setItem(storageKey, '1');
    } catch {
      // Sem sessionStorage, nada a marcar.
    }
    const timer = setTimeout(() => setShow(false), RIBBON_MS);
    return () => clearTimeout(timer);
  }, [show, storageKey]);
  if (!show) return null;
  return createPortal(
    <div aria-hidden="true" className="fx-root fx-ribbon-layer" data-reduced={reduced || undefined}>
      {children}
    </div>,
    document.body,
  );
}

// ---------- Dia dos Namorados (namorados) ----------

// O coração da logo, em um quadrado de 10 × 10.
const HEART = 'M5 9C1.5 6.6 0.5 4.6 0.5 3.1 0.5 1.6 1.7 0.5 3 0.5c0.9 0 1.6 0.5 2 1.2C5.4 1 6.1 0.5 7 0.5c1.3 0 2.5 1.1 2.5 2.6 0 1.5-1 3.5-4.5 5.9z';
const HEART_COLORS = ['#e2456a', '#f38ba3', '#c8324f'];
const HEART_TIME = [14, 24];

/** Corações subindo: um elemento por coração (subida, balanço de ±16px e pulso no mesmo keyframe). */
function Hearts({ count, seed }) {
  const hearts = useMemo(() => {
    const random = seeded(seed);
    return Array.from({ length: count }, (_, index) => {
      const time = between(random, ...HEART_TIME);
      return {
        key: index,
        left: `${between(random, 0, 100).toFixed(2)}%`,
        size: Math.round(between(random, 8, 16)),
        color: HEART_COLORS[index % HEART_COLORS.length],
        drift: `${Math.round(between(random, -16, 16))}px`,
        time: `${time.toFixed(2)}s`,
        delay: `${(-random() * time).toFixed(2)}s`,
      };
    });
  }, [count, seed]);
  return hearts.map((heart) => (
    <span key={heart.key} className="fx-heart" style={{ left: heart.left, '--drift': heart.drift, animationDuration: heart.time, animationDelay: heart.delay }}>
      <svg width={heart.size} height={heart.size} viewBox="0 0 10 10"><path d={HEART} fill={heart.color} /></svg>
    </span>
  ));
}

/**
 * Ratinho passeando: um elemento só, da largura do encaixe, com o ratinho na ponta direita; desliza de -100% a 0
 * (6s, três passinhos) e espera de 14 a 24s até a próxima volta (de 20 a 30s no total).
 */
function MouseWalk() {
  const [cycle, setCycle] = useState(() => ({ key: 0, wait: 4 }));
  const random = useMemo(() => seeded(131), []);
  const next = (event) => {
    if (event.target !== event.currentTarget) return;
    setCycle((current) => ({ key: current.key + 1, wait: between(random, 14, 24) }));
  };
  return (
    <span key={cycle.key} className="fx-mouse-run" style={{ animationDelay: `${cycle.wait.toFixed(2)}s` }} onAnimationEnd={next}>
      <span className="fx-mouse" style={{ animationDelay: `${cycle.wait.toFixed(2)}s` }}>
        <svg width="18" height="12" viewBox="0 0 18 12">
          <path d="M1 9 Q-1 4 3 6" fill="none" stroke="#c8324f" strokeWidth="1.2" strokeLinecap="round" />
          <ellipse cx="9" cy="8" rx="6.5" ry="3.8" fill="#c8324f" />
          <circle cx="13" cy="4.2" r="2.4" fill="#c8324f" />
          <circle cx="15.4" cy="7.4" r="0.7" fill="#fdf6f7" />
        </svg>
      </span>
    </span>
  );
}

/** Fileira de corações de papel pendurados, só nos Dias dos Namorados. */
function HeartGarland() {
  return (
    <span className="fx-garland">
      {HEART_COLORS.concat(HEART_COLORS, HEART_COLORS).map((color, index) => (
        <span key={index} className="fx-garland-heart" style={{ '--hang': `${10 + (index % 3) * 6}px` }}>
          <svg width="16" height="16" viewBox="0 0 10 10"><path d={HEART} fill={color} stroke="#3a2a2e" strokeOpacity="0.25" strokeWidth="0.4" /></svg>
        </span>
      ))}
    </span>
  );
}

const BITE_MS = 700;

/**
 * Mordida no clique: ao favoritar (qualquer [data-favorite]), o botão dá um pulo de 300ms e saem 3 coraçõezinhos
 * dele, em uma camada fixa por cima, só visual. A lógica do botão não muda.
 */
function useFavoriteBite(on) {
  useEffect(() => {
    if (!on) return undefined;
    const bursts = new Set();
    const onClick = (event) => {
      const button = event.target.closest?.('[data-favorite]');
      if (!button) return;
      button.dataset.fxHop = '';
      const box = button.getBoundingClientRect();
      const burst = document.createElement('div');
      burst.className = 'fx-root fx-burst';
      burst.setAttribute('aria-hidden', 'true');
      burst.style.left = `${box.left + box.width / 2}px`;
      burst.style.top = `${box.top + box.height / 2}px`;
      burst.innerHTML = [-1, 0, 1].map((dir) => (
        `<span class="fx-burst-heart" style="--dir:${dir}"><svg width="9" height="9" viewBox="0 0 10 10"><path d="${HEART}" fill="#e2456a"/></svg></span>`
      )).join('');
      document.body.append(burst);
      bursts.add(burst);
      setTimeout(() => {
        delete button.dataset.fxHop;
        burst.remove();
        bursts.delete(burst);
      }, BITE_MS);
    };
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      bursts.forEach((burst) => burst.remove());
      document.querySelectorAll('[data-fx-hop]').forEach((node) => { delete node.dataset.fxHop; });
    };
  }, [on]);
}

// ---------- Devoradores de Estrelas (petrova) ----------

/*
  A linha de Petrova na borda de baixo do header: fina no sol (à esquerda), larga no planeta (à direita). O desenho tem
  1000 × 18 e estica na largura; o sol e o planeta são elementos à parte, para continuarem redondos. SKY é o preto do
  header até o meio da linha: abaixo dela já é a barra de filtros.
*/
const PETROVA_BEAM = 'M22 8.4C70 5.6 130 4.9 210 5.3C450 6.6 760 5.4 978 2.4V15.6C760 11.8 450 9.2 210 7.4C130 6.9 70 7.5 22 10.2Z';
const PETROVA_SKY = 'M0 0H1000V9H978C760 8.6 450 7.9 210 6.3C130 5.9 70 6.5 22 9.3H0Z';
// Os astrófagos em trânsito: tamanho, altura e tempo de cada pontinho.
const ASTROPHAGES = [
  { size: 3, top: 7.5, time: 17, delay: -2 },
  { size: 2, top: 5.5, time: 21, delay: -6.5 },
  { size: 3, top: 9.5, time: 19, delay: -9 },
  { size: 2, top: 8, time: 15, delay: -11.5 },
  { size: 4, top: 6.5, time: 23, delay: -15 },
  { size: 2, top: 10.5, time: 18, delay: -4.5 },
  { size: 3, top: 5, time: 20, delay: -17.5 },
  { size: 2, top: 9, time: 16, delay: -13 },
];

/**
 * O brilho do sol da linha, de 1 a 0,5: em março ele enfraquece um pouco a cada dia, como no livro. Nos outros meses
 * (o tema escolhido à mão), cheio.
 */
export const sunLevel = (date = new Date()) => (date.getMonth() === 2 ? 1 - (0.5 * (date.getDate() - 1)) / 30 : 1);

const petrovaShape = (d, fill) => (
  <svg className="fx-petrova-beam" viewBox="0 0 1000 18" preserveAspectRatio="none">
    <path d={d} fill={fill} />
  </svg>
);

/**
 * A linha, o sol, o planeta, os astrófagos passando e a nave, que anda com a rolagem da página (só no CSS). A cauda da
 * raposa sai de trás da linha: por cima do preto, por baixo do vermelho.
 */
function PetrovaLine({ mobile, reduced, tail }) {
  const dots = reduced ? [] : ASTROPHAGES.slice(0, mobile ? 4 : ASTROPHAGES.length);
  return (
    <span className="fx-petrova-line">
      {petrovaShape(PETROVA_SKY, 'var(--header)')}
      {tail && <FoxTail />}
      {petrovaShape(PETROVA_BEAM, '#ff4157')}
      <span className="fx-petrova-space">
        {dots.map((dot) => (
          <span key={dot.delay} className="fx-petrova-track fx-petrova-drift" style={{ animationDuration: `${dot.time}s`, animationDelay: `${dot.delay}s` }}>
            <span className="fx-petrova-dot" style={{ '--top': `${dot.top}px`, width: `${dot.size}px`, height: `${dot.size}px` }} />
          </span>
        ))}
        <span className="fx-petrova-track fx-petrova-trip">
          <svg className="fx-petrova-ship" width="16" height="7" viewBox="0 0 16 7">
            <path d="M0 3.5 3.4 1.6v3.8z" fill="#ffc14d" />
            <path d="M3 .8h6.6C12.6.8 14.8 2 16 3.5 14.8 5 12.6 6.2 9.6 6.2H3z" fill="#f4ecdf" />
          </svg>
        </span>
      </span>
      <span className="fx-petrova-sun"><span style={{ opacity: sunLevel().toFixed(2) }} /></span>
      <span className="fx-petrova-planet" />
    </span>
  );
}

// A cauda da logo em pé, para espiar por cima da linha.
const FOX_WAIT = [14, 24];

function FoxTail() {
  return (
    <PeekingTail className="fx-fox-tail" den="fx-fox-den" seed={151} wait={FOX_WAIT}>
      <svg width="28" height="38" viewBox="0 0 28 38">
        <path d="M12 38C11 30 3 26 4 16 5 7 12 3 20 0c-1 5 5 9 4 18-1 10-8 12-8 20z" fill="#ec6a33" />
        <path d="M4.4 13.5 8.6 16.5l3-4 3.8 4.5 3.4-4 5.3 3.5C24.4 9 19 5 20 0 12 3 5.8 6.5 4.4 13.5z" fill="#f4ecdf" />
      </svg>
    </PeekingTail>
  );
}

/* Visão infravermelha dos sprites: luminância e depois uma rampa do preto ao rosa-claro, passando pelo vermelho Petrova. */
function InfraredFilter() {
  return (
    <svg className="fx-gb-defs" width="0" height="0" focusable="false">
      <filter id="infravermelho" colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values="0.299 0.587 0.114 0 0 0.299 0.587 0.114 0 0 0.299 0.587 0.114 0 0 0 0 0 1 0" />
        <feComponentTransfer>
          <feFuncR type="table" tableValues="0.06 0.33 0.80 1 1" />
          <feFuncG type="table" tableValues="0.01 0.03 0.11 0.36 0.91" />
          <feFuncB type="table" tableValues="0.03 0.09 0.22 0.42 0.88" />
        </feComponentTransfer>
      </filter>
    </svg>
  );
}
const ASTROPHAGE_TIME = [24, 38];

// ---------- Noites Brancas (noites) ----------

/*
  O canal de São Petersburgo na borda do header: o céu nas faixas do "pedia" da logo, a grade preta na frente e o sol entre
  os dois. O sol começa no vão depois da logo, anda com a rolagem da página até o fim do header e não se põe: no meio do
  caminho só encosta no horizonte (só no CSS). A cada volta, um chapéu-coco sobe de trás da grade, cumprimenta e some;
  se o sol estiver em um vão livre, sobe em cima dele, e os dois refazem o "i" da logo.
*/
function CanalRail({ hat, width }) {
  const ref = useRef(null);
  useEffect(() => {
    const rail = ref.current;
    const slot = rail.closest('[data-fx-slot]');
    const brand = slot?.parentElement.querySelector('.header-brand')?.getBoundingClientRect();
    const span = brand?.width ? freeSpans(slot).find(([start]) => start >= brand.right) : null;
    if (span) rail.style.setProperty('--sun-from', `${Math.round(span[0] + TAIL_MIN_GAP / 2)}px`);
    else rail.style.removeProperty('--sun-from');
  }, [width]);
  return (
    <span ref={ref} className="fx-canal">
      <span className="fx-canal-sky" />
      <span className="fx-canal-space">
        <span className="fx-canal-track"><span className="fx-canal-sun" /></span>
      </span>
      {hat && <PeekingHat />}
      <span className="fx-canal-rail" />
    </span>
  );
}

const HAT_WAIT = [13, 22];

/** O chapéu e o bigode do "i" da logo, sem ninguém embaixo: é um mímico. */
function PeekingHat() {
  return (
    <PeekingTail className="fx-hat" den="fx-hat-den" seed={173} wait={HAT_WAIT} onto=".fx-canal-sun">
      <svg className="fx-hat-top" width="36" height="21" viewBox="-30 -29 60 35">
        <path d="M-17.5 1C-20-15-14-27.5 0-27.5S20-15 17.5 1Z" fill="#17131c" />
        <path d="M-17.9-1.4C-18.4-4-18.5-6.4-18.2-9C-8-6.6 8-6.6 18.2-9C18.5-6.4 18.4-4 17.9-1.4C8 1.2-8 1.2-17.9-1.4Z" fill="#f16e1e" />
        <path d="M-29-5.4C-28 1.4-13 5.2 0 5.2S28 1.4 29-5.4C29.3-8 26-8.6 24.6-6.4C21.2-2.6 10-.8 0-.8S-21.2-2.6-24.6-6.4C-26-8.6-29.3-8-29-5.4Z" fill="#17131c" />
      </svg>
      <svg className="fx-hat-mustache" width="24" height="7" viewBox="-27 -7.5 54 15.5">
        <path d="M0-1.6C3-6.4 9.6-7 13.6-3.6C17-.8 20.6-.6 22.6-3.4C23.8-5.2 26.6-4.4 26.4-2.2C26 3.6 19 7.4 11.8 6.4C6.6 5.6 2 3.4 0 .8C-2 3.4-6.6 5.6-11.8 6.4C-19 7.4-26 3.6-26.4-2.2C-26.6-4.4-23.8-5.2-22.6-3.4C-20.6-.6-17-.8-13.6-3.6C-9.6-7-3-6.4 0-1.6Z" fill="#17131c" />
      </svg>
    </PeekingTail>
  );
}

// ---------- Memórias do Subsolo (subsolo) ----------

// Onde fica a vela do "i" na logo, em fração da largura dela: a luz do porão começa embaixo.
const CANDLE_AT = 0.857;
// A que distância do mouse, em px, os olhos se fecham.
const SHY_DISTANCE = 96;

/** Os olhos da fresta fecham com o mouse por perto (data-shy): espiam, mas não gostam de ser vistos. */
function useShyEyes(ref) {
  useEffect(() => {
    if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return undefined;
    let frame = 0;
    let pointer = null;
    const look = () => {
      frame = 0;
      const eyes = ref.current;
      if (!eyes) return;
      const box = eyes.getBoundingClientRect();
      const away = Math.hypot(pointer.x - box.left - box.width / 2, pointer.y - box.top - box.height / 2);
      eyes.toggleAttribute('data-shy', away < SHY_DISTANCE);
    };
    const onMove = (event) => {
      pointer = { x: event.clientX, y: event.clientY };
      // Longe do header nem mede: só abre os olhos, se estavam fechados.
      if (event.clientY > SHY_DISTANCE * 3) ref.current?.removeAttribute('data-shy');
      else frame ||= requestAnimationFrame(look);
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      document.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}

/*
  O assoalho na borda do header: o site é o porão embaixo dele. O Chandelure anda lá conforme a página rola (só no CSS), e a
  luz da chama passa pelas frestas entre as tábuas, começando embaixo da vela da logo. De tempos em tempos, uma fresta se
  abre em cima da luz e os olhos dele espiam. Chama e olhos nas cores do sprite.
*/
function FloorLine({ width }) {
  const ref = useRef(null);
  const eyes = useRef(null);
  useShyEyes(eyes);
  useEffect(() => {
    const floor = ref.current;
    const bar = floor.getBoundingClientRect();
    const logo = floor.closest('[data-fx-slot]')?.parentElement.querySelector('.header-brand img')?.getBoundingClientRect();
    if (logo?.width) floor.style.setProperty('--candle', `${Math.round(logo.left + logo.width * CANDLE_AT - bar.left)}px`);
    else floor.style.removeProperty('--candle');
  }, [width]);
  return (
    <span ref={ref} className="fx-floor">
      <span className="fx-floor-under">
        <span className="fx-floor-track"><span className="fx-floor-light" /></span>
      </span>
      <span className="fx-floor-planks" />
      <span className="fx-floor-over">
        <span className="fx-floor-track">
          <span ref={eyes} className="fx-floor-eyes">
            <svg width="40" height="11" viewBox="0 0 40 11">
              <path d="M2 .6 38 0 40 9.6 1 11z" fill="#050205" />
              <g className="fx-floor-glance" fill="#ffe620"><circle cx="11" cy="5.5" r="3.5" /><circle cx="29" cy="5.5" r="3.5" /></g>
            </svg>
          </span>
        </span>
      </span>
    </span>
  );
}

// ---------- Antes que o Café Esfrie (cafe) ----------

/*
  As xícaras do balcão, uma para cada evolução da Eevee, na ordem da Pokédex: a posição no header (%), a cor da louça e a da
  faixa. `turn`: a vez dela na volta das orelhas.
*/
const CUPS = [
  { id: 'vaporeon', left: 4.5, cup: '#6db9dc', band: '#f4e9bd', turn: 5 },
  { id: 'jolteon', left: 17, cup: '#f6d54a', band: '#fffaf4', turn: 2 },
  { id: 'flareon', left: 29, cup: '#e8783a', band: '#f8e2a4', turn: 0 },
  { id: 'espeon', left: 42.5, cup: '#cfa3dc', band: '#d3163a', turn: 6 },
  { id: 'umbreon', left: 55, cup: '#2b2933', band: '#f4cf4f', turn: 3 },
  { id: 'leafeon', left: 68.5, cup: '#f0e2ad', band: '#6fae54', turn: 7 },
  { id: 'glaceon', left: 81, cup: '#b4e3ee', band: '#4a8fb4', turn: 1 },
  { id: 'sylveon', left: 94, cup: '#f7b3cb', band: '#7cc8e8', turn: 4 },
];
// Quanto cada xícara espera pela vez dela, em segundos: as orelhas saem de uma por vez.
const EARS_TURN = 6;

/*
  O balcão na borda do header. O vapor passa de xícara em xícara com a rolagem da página (só no CSS): a que ficou para trás
  esfriou. Entre uma e outra, duas orelhas saem de uma das xícaras, como no "i" da logo.
*/
function CafeCounter({ ears }) {
  const stops = Object.fromEntries(CUPS.map((cup, index) => [`--cup-${index + 1}`, `${cup.left}%`]));
  return (
    <span className="fx-counter" style={stops}>
      <span className="fx-counter-wall" />
      {CUPS.map((cup, index) => (
        <span key={cup.id} className="fx-cup-spot" style={{ '--at': `var(--cup-${index + 1})` }}>
          <span className="fx-cup">
            {ears && (
              <span className="fx-cup-den">
                <svg className="fx-cup-ears" width="20" height="14" viewBox="0 0 20 14" style={{ animationDelay: `${cup.turn * EARS_TURN + 3}s` }}>
                  <path d="M3.9 14C2.4 9.5 1.9 4.7 2.9.4 6.7 2.7 9.1 7.7 8.6 14zM16.1 14C17.6 9.5 18.1 4.7 17.1.4 13.3 2.7 10.9 7.7 11.4 14z" fill="#d18d4c" />
                  <path d="M4.9 14C3.9 10.5 3.5 7.2 4 4 6.3 6 7.3 9.5 7.1 14zM15.1 14C16.1 10.5 16.5 7.2 16 4 13.7 6 12.7 9.5 12.9 14z" fill="#5a2a15" />
                </svg>
              </span>
            )}
            <svg className="fx-cup-body" width="22" height="13" viewBox="0 0 22 13">
              <path d="M15.5 2.6h1.7a3 3 0 0 1 0 6h-2.7" fill="none" stroke={cup.cup} strokeWidth="2" />
              <path d="M0 0h16c0 6.5-2 10.5-4.5 13h-7C2 10.5 0 6.5 0 0z" fill={cup.cup} />
              <path d="M.4 3.5h15.2q-.2 1.6-.6 3H1q-.4-1.4-.6-3z" fill={cup.band} />
            </svg>
          </span>
        </span>
      ))}
      <span className="fx-counter-track">
        <svg className="fx-steam" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#fffaf4" strokeWidth="1.8" strokeLinecap="round">
          <path className="fx-steam-wisp" d="M4 13C1.5 9.5 6 8 3.8 4" />
          <path className="fx-steam-wisp" d="M10 13c-2.5-4 2-6 0-11" />
        </svg>
      </span>
      <span className="fx-counter-top" />
    </span>
  );
}

// ---------- "Limpar tudo" (petrova, noites, subsolo e cafe) ----------

// A cauda da logo, virada para a corrida (base à esquerda, ponta creme à direita).
const SWEEP_TAIL = '<svg width="150" height="34" viewBox="0 0 150 34"><path d="M0 8C9 12 18 15 27 17C46 23 70 31 97 33C113 34 130 33 143 29C141 28 139 26 137 24C142 22 147 21 150 20C147 18 145 16 143 14C146 12 149 11 150 9C143 4 134 1 123 1C107 1 91 6 74 8C57 10 38 10 24 8C15 7 7 7 0 8Z" fill="#ec6a33"/><path d="M106 2C111 1 117 1 123 1C134 1 143 4 150 9C149 11 146 12 143 14C145 16 147 18 150 20C147 21 142 22 137 24C139 26 141 28 143 29C132 32 118 34 104 33L98 26L107 21L97 16L106 11L98 7Z" fill="#f4ecdf"/></svg>';

/** A bengala de gelo deitada, da borda da janela até passar do último chip, com a volta em quinas em torno dele. */
function hookSvg(length, height) {
  const radius = height / 2 + 7;
  const x = length - radius - 7;
  const points = [[-20, 9]];
  // A vara é torta: um cotovelo a cada 150px.
  for (let at = 110, side = 1; at < x - 50; at += 150, side = -side) points.push([at, 8 + side * 1.7]);
  for (const angle of [-90, -54, -18, 18, 54, 90]) {
    const turn = (angle * Math.PI) / 180;
    points.push([x + radius * Math.cos(turn), 8 + radius + radius * Math.sin(turn)]);
  }
  const line = points.map((point) => point.map((value) => value.toFixed(1)).join(' ')).join('L');
  // A ponta do contorno passa 1,75px da do gelo, para fechar o traço preto em volta dela.
  const stroke = (color, width, tip, shift = 0) => (
    `<path d="M${line}h${tip}" transform="translate(0 ${shift})" stroke="${color}" stroke-width="${width}"/>`
  );
  return `<svg class="fx-hook" width="${length}" height="${radius * 2 + 16}" fill="none" stroke-linejoin="round">${stroke('#17131c', 12, -14.75)}${stroke('#86cbe2', 8.5, -13)}${stroke('#dcf3fa', 4, -13, -2)}</svg>`;
}

/** O risco de quem escreveu e se arrependeu: laçadas de caneta de uma ponta à outra dos chips, cada volta um pouco diferente. */
function scribbleSvg(width, height) {
  const random = seeded(191);
  const points = [];
  const STEPS = 14; // pontos por volta
  for (let x = 14; x < width - 16; x += between(random, 9, 14)) {
    const tall = height * between(random, 0.3, 0.44);
    const wide = between(random, 9, 14);
    const lift = height * between(random, -0.05, 0.05);
    for (let step = 0; step < STEPS; step += 1) {
      const turn = (step / STEPS) * 2 * Math.PI;
      // A letra é inclinada: em cima, a volta vai para a direita.
      points.push([x + (step / STEPS) * 11 - wide * Math.cos(turn) + tall * 0.35 * Math.sin(turn), height / 2 + lift - tall * Math.sin(turn)]);
    }
  }
  const line = points.map((point) => point.map((value) => value.toFixed(1)).join(' ')).join('L');
  return `<svg width="${width}" height="${height}" fill="none" stroke="#e23bab" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M${line}"/></svg>`;
}

// Um dos três relógios do café, com os ponteiros em um grupo à parte: eles rodam para trás.
const REWIND_CLOCK = '<svg width="42" height="42" viewBox="0 0 42 42"><circle cx="21" cy="21" r="19" fill="#fffaf5" stroke="#24130c" stroke-width="3.5"/><path d="M21 6v4M21 32v4M6 21h4M32 21h4" stroke="#24130c" stroke-width="2.5"/><g class="fx-rewind-hands" stroke="#24130c" stroke-linecap="round" fill="none"><path d="M21 21v-8" stroke-width="3.5"/><path d="M21 21l9 6" stroke-width="2.5"/></g><circle cx="21" cy="21" r="2.5" fill="#d3163a"/></svg>';

/** Marca em cada chip quando a peça chega nele, indo da direita para a esquerda: em `ms`, do fim (`end`) ao começo. */
function delayFromRight(group, box, end, ms) {
  for (const child of group.children) {
    const { left, right } = child.getBoundingClientRect();
    const passed = 1 - ((left + right) / 2 - box.left) / end;
    child.style.setProperty('--sweep-delay', `${Math.round(Math.max(0, passed) * ms)}ms`);
  }
}

/*
  Como cada tema limpa os filtros. `prepare` recebe o grupo dos chips, a caixa dele e onde termina o botão, marca o que o CSS
  precisa e devolve a camada: onde ela fica e o desenho.
*/
const SWEEPS = {
  // Nickit apaga as pegadas com a cauda: varre os chips da direita para a esquerda, e cada um some quando ela chega nele.
  tail: {
    ms: 430,
    prepare(group, box, end) {
      delayFromRight(group, box, end, this.ms * 0.7);
      return { left: box.left, top: box.top, width: end, height: box.height, html: `<span class="fx-sweep-tail">${SWEEP_TAIL}</span>` };
    },
  },
  // A bengala do Mr. Rime entra da coxia, engancha os chips e puxa todos para fora do palco (Screen Cleaner, a habilidade).
  hook: {
    ms: 560,
    prepare(group, box) {
      // Em mais de uma linha, "Limpar tudo" pode não ser o que chega mais longe.
      const end = Math.max(...[...group.children].map((child) => child.getBoundingClientRect().right));
      const length = Math.round(end + 30);
      group.style.setProperty('--hook-run', `${length + 20}px`);
      return { left: 0, top: box.top - 15, width: length, height: box.height, run: `${length + 20}px`, html: hookSvg(length, box.height) };
    },
  },
  // O homem do subsolo risca o que escreveu: o traço cruza os chips, e só depois eles somem.
  scribble: {
    ms: 560,
    prepare(group, box) {
      const width = Math.round(Math.max(...[...group.children].map((child) => child.getBoundingClientRect().right)) - box.left + 12);
      const height = Math.round(box.height);
      return { left: box.left - 6, top: box.top, width, height, html: `<span class="fx-scribble"><span>${scribbleSvg(width, height)}</span></span>` };
    },
  },
  // A volta no tempo do café: o relógio passa com os ponteiros ao contrário, e o último filtro é o primeiro a sair.
  rewind: {
    ms: 620,
    prepare(group, box, end) {
      delayFromRight(group, box, end, this.ms * 0.72);
      return { left: box.left, top: box.top, width: end, height: box.height, html: `<span class="fx-rewind">${REWIND_CLOCK}</span>` };
    },
  },
};

/**
 * A limpeza dos filtros com a decoração do tema (`kind`, uma das de SWEEPS): o clique em "Limpar tudo"
 * ([data-clear-filters]) espera a animação e só no fim chega ao botão; antes disso os chips sairiam e o título subiria por
 * baixo dela. A lógica do botão não muda; sem os efeitos do tema ou com movimento reduzido, o clique vale na hora.
 */
function useClearSweep(kind) {
  useEffect(() => {
    if (!kind) return undefined;
    const { ms } = SWEEPS[kind];
    let sweep = null;
    let replaying = false;
    const stop = () => {
      if (!sweep) return;
      clearTimeout(sweep.timer);
      sweep.layer.remove();
      delete sweep.group.dataset.fxSweep;
      sweep = null;
    };
    const onClick = (event) => {
      const button = event.target.closest?.('[data-clear-filters]');
      const group = button?.closest('[role="group"]');
      if (!group || replaying) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (sweep) return;
      const box = group.getBoundingClientRect();
      const end = button.getBoundingClientRect().right - box.left;
      const { left, top, width, height, run, html } = SWEEPS[kind].prepare(group, box, end);
      group.dataset.fxSweep = kind;
      const layer = document.createElement('div');
      layer.className = 'fx-root fx-sweep';
      layer.setAttribute('aria-hidden', 'true');
      layer.innerHTML = html;
      Object.assign(layer.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
      if (run) layer.style.setProperty('--hook-run', run);
      document.body.append(layer);
      const timer = setTimeout(() => {
        stop();
        replaying = true;
        button.click();
        replaying = false;
      }, ms);
      sweep = { group, layer, timer };
    };
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      stop();
    };
  }, [kind]);
}
const SWEEP_OF = { petrova: 'tail', noites: 'hook', subsolo: 'scribble', cafe: 'rewind' };

/** O som do tema ao favoritar, com "Sons do tema" ligado na Aparência. Só ao entrar nos favoritos, não ao sair. */
function useFavoriteSound(play) {
  useEffect(() => {
    if (!play) return undefined;
    const onClick = (event) => {
      if (event.target.closest?.('[data-favorite]')?.getAttribute('aria-pressed') === 'false') play();
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [play]);
}

// ---------- Montagem por tema ----------

/**
 * O que cada decoração monta, sem DOM: { inside, edge, page } (atrás do conteúdo do header, na borda de baixo dele e
 * na camada fixa da página). Puro, para os testes.
 */
export function fxParts(fx, { width, reduced, lite = false }) {
  const mobile = width < 640;
  // Quantas partículas: a metade no celular, e a metade de novo em aparelho fraco ou com economia de dados.
  const many = (desktop) => Math.max(1, Math.round((mobile ? desktop / 2 : desktop) * (lite ? 0.5 : 1)));
  const inside = [];
  const edge = [];
  let page = null;

  if (fx === 'natal') {
    edge.push(<ChristmasLights key="lights" width={width} />);
    if (!reduced) {
      inside.push(<Snow key="snow" className="fx-snow-header" count={many(14)} seed={11} color="#ffffff" {...HEADER_SNOW} />);
      page = <Snow className="fx-snow-page" count={many(28)} seed={23} color="#b9cde3" {...PAGE_SNOW} />;
    }
  } else if (fx === 'pascoa') {
    edge.push(<Eggs key="eggs" mobile={mobile} />);
  } else if (fx === 'junina') {
    edge.push(<Bunting key="bunting" width={width} />);
    if (!reduced) {
      inside.push(<Falling key="confetti" className="fx-snow-header" count={many(8)} seed={53} piece={confettiPiece} {...CONFETTI_HEADER} />);
    }
    page = (
      <>
        {/* Fogueira: brilho quente saindo do canto de baixo, parado com movimento reduzido. */}
        <div className="fx-bonfire" />
        {!reduced && <Falling className="fx-snow-page" count={many(20)} seed={67} piece={confettiPiece} {...CONFETTI_PAGE} />}
      </>
    );
  } else if (fx === 'halloween') {
    edge.push(...(mobile ? [MOBILE_ROOT] : ROOTS).map((root) => <Root key={root.left} root={root} />));
    inside.push(...EYE_PAIRS.filter((pair) => !mobile || pair.side === 'left').map((pair) => <EyePair key={pair.side} pair={pair} />));
    if (!reduced) {
      inside.push(<Falling key="leaves" className="fx-snow-header" count={many(10)} seed={71} piece={leafPiece} {...LEAVES_HEADER} />);
    }
    const wisps = width >= 1024 ? WISPS : [];
    if (!reduced || wisps.length) {
      page = (
        <>
          {wisps.map((wisp) => (
            <span
              key={wisp.left}
              className="fx-wisp"
              style={{ left: `${wisp.left}%`, top: `${wisp.top}%`, animationDuration: `${wisp.duration}s`, animationDelay: `${wisp.delay}s` }}
            />
          ))}
          {!reduced && <Falling className="fx-snow-page" count={many(18)} seed={83} piece={leafPiece} {...LEAVES_PAGE} />}
        </>
      );
    }
  } else if (fx === 'verao') {
    edge.push(
      <span key="sea" className="fx-waves">
        <span className="fx-wave fx-wave-back" />
        <span className="fx-wave fx-wave-front" />
      </span>,
    );
    if (!reduced) {
      inside.push(<WhaleTail key="tail" />);
      if (width >= 1024) inside.push(...GULLS.map((gull) => <Gull key={gull.top} gull={gull} />));
    }
    // Sol no canto de cima, atrás do conteúdo; os raios giram devagar (parados com movimento reduzido).
    page = (
      <span className="fx-sun">
        <svg className="fx-sun-rays" width="76" height="76" viewBox="-38 -38 76 76">
          {Array.from({ length: 12 }, (_, index) => (
            <rect key={index} x="-1.5" y="-36" width="3" height="10" rx="1.5" fill="#ff9f1c" transform={`rotate(${index * 30})`} />
          ))}
        </svg>
        <span className="fx-sun-core" />
      </span>
    );
  } else if (fx === 'primavera') {
    edge.push(<Flowers key="flowers" mobile={mobile} />);
    if (!reduced) {
      inside.push(<Falling key="petals" className="fx-snow-header" count={many(10)} seed={89} piece={petalPiece} {...PETALS} />);
      page = <Falling className="fx-snow-page" count={many(18)} seed={97} piece={petalPiece} {...PETALS} />;
    }
  } else if (fx === 'ilusao') {
    // A troca dos sprites e o tremor da logo são CSS sobre o <html> marcado (ThemeFx); aqui, só a neblina.
    page = <Fog />;
  } else if (fx === 'aniversario') {
    if (!reduced) {
      inside.push(<Motes key="motes" kind="light" count={many(6)} seed={101} duration={LIGHT_TIME} />);
      // Algumas luzes da página são lumimoscas (Hollow Knight): corpo e asas, subindo como as outras.
      page = (
        <>
          <Motes kind="light" count={many(14)} seed={103} duration={LIGHT_TIME} />
          <Motes kind="lumafly" count={many(4)} seed={109} duration={LIGHT_TIME} />
          <Motes kind="dust" count={many(12)} seed={107} duration={DUST_TIME} />
        </>
      );
    }
  } else if (fx === 'namorados') {
    if (!reduced) {
      inside.push(<Hearts key="hearts" count={many(8)} seed={113} />);
      if (width >= 1024) edge.push(<MouseWalk key="mouse" />);
      page = <Hearts count={many(16)} seed={127} />;
    }
  } else if (fx === 'petrova') {
    // A cauda só onde a barra do header é a faixa de baixo: em telas menores, ela sairia atrás dos filtros.
    edge.push(<PetrovaLine key="line" mobile={mobile} reduced={reduced} tail={!reduced && width >= 1024} />);
    // O infravermelho no hover dos cards é CSS sobre o <html> marcado (ThemeFx); aqui vai o filtro que ele usa.
    page = (
      <>
        <InfraredFilter />
        {!reduced && <Motes kind="astrophage" count={many(10)} seed={157} duration={ASTROPHAGE_TIME} />}
      </>
    );
  } else if (fx === 'noites') {
    // Nada solto na página: o céu dela é o fundo do tema. O sapateado no hover dos cards é CSS sobre o <html> marcado.
    edge.push(<CanalRail key="canal" width={width} hat={!reduced && width >= 1024} />);
  } else if (fx === 'subsolo') {
    // A vela que acende no hover dos cards é CSS sobre o <html> marcado, como o vapor do café.
    edge.push(<FloorLine key="floor" width={width} />);
  } else if (fx === 'cafe') {
    // As orelhas só com o menu na mesma linha da logo: abaixo disso ele fica colado na borda, e elas subiriam por trás dele.
    edge.push(<CafeCounter key="counter" ears={!reduced && width >= 1280} />);
  } else if (fx === 'gameboy') {
    // Só o filtro dos sprites: o cursor do menu e a tela de ligar são CSS sobre o <html> marcado (ThemeFx).
    page = <GameBoyFilter />;
  }

  return { inside, edge, page };
}

function FxParts({ fx, slots, width, reduced }) {
  const { inside, edge, page } = fxParts(fx, { width, reduced, lite: LITE });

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

const OWN_EDGE = new Set(['verao', 'petrova', 'noites', 'subsolo', 'cafe']);

function ThemeFx() {
  const theme = useActiveTheme();
  const enabled = useThemeFxEnabled();
  const reduced = useSyncExternalStore(subscribeReduced, readReduced);
  const width = useViewportWidth();
  const slots = useSlots();
  const fx = enabled ? fxFor(theme) : null;

  // O mar do Verão, a linha de Petrova, o canal, o assoalho e o balcão substituem a borda rasgada do header só enquanto a
  // decoração está montada.
  useEffect(() => {
    if (!OWN_EDGE.has(fx)) return undefined;
    document.documentElement.dataset.fxEdge = fx;
    return () => { delete document.documentElement.dataset.fxEdge; };
  }, [fx]);

  // Pokémon Day: o <html> marcado liga o filtro dos sprites e o cursor do menu; desmontado (outro tema ou "Efeitos
  // do tema" desligado), tudo volta ao normal. Na primeira vez na sessão, a logo desce como na tela de ligar.
  useEffect(() => {
    if (fx !== 'gameboy') return undefined;
    const root = document.documentElement;
    root.dataset.fxGb = '';
    let timer = 0;
    let booted = true;
    try {
      booted = window.sessionStorage.getItem(GB_BOOT_KEY) === '1';
      window.sessionStorage.setItem(GB_BOOT_KEY, '1');
    } catch {
      // Sem sessionStorage, a tela de ligar fica de fora.
    }
    if (!booted && !reduced) {
      root.dataset.gbBoot = '';
      timer = setTimeout(() => { delete root.dataset.gbBoot; }, GB_BOOT_MS);
    }
    return () => {
      clearTimeout(timer);
      delete root.dataset.fxGb;
      delete root.dataset.gbBoot;
    };
  }, [fx]); // eslint-disable-line react-hooks/exhaustive-deps -- a tela de ligar só olha o movimento reduzido na montagem

  // 1º de abril: o <html> marcado liga a troca dos sprites pelo Zoroark no hover. A logo treme a cada 15–25s
  // (300 ms), menos com movimento reduzido.
  useEffect(() => {
    if (fx !== 'ilusao') return undefined;
    const root = document.documentElement;
    root.dataset.fxIllusion = '';
    let timer = 0;
    const schedule = () => {
      timer = setTimeout(() => {
        root.dataset.fxTremor = '';
        timer = setTimeout(() => { delete root.dataset.fxTremor; schedule(); }, TREMOR_MS);
      }, 15000 + Math.random() * 10000);
    };
    if (!reduced) schedule();
    return () => {
      clearTimeout(timer);
      delete root.dataset.fxIllusion;
      delete root.dataset.fxTremor;
    };
  }, [fx, reduced]);

  // Devoradores de Estrelas: o <html> marcado liga o infravermelho dos sprites, no hover ou em todos.
  const infrared = useInfraredVision();
  useEffect(() => {
    if (fx !== 'petrova') return undefined;
    document.documentElement.dataset.fxInfrared = infrared ? 'all' : '';
    return () => { delete document.documentElement.dataset.fxInfrared; };
  }, [fx, infrared]);

  useFavoriteBite(fx === 'namorados' && !reduced);
  useClearSweep(reduced ? null : SWEEP_OF[fx]);
  useFavoriteSound(useThemeSound() && fx ? THEME_SOUNDS[theme]?.play : null);

  if (!fx) return null;
  const party = partyThemeFor();
  return (
    <>
      <FxParts fx={fx} slots={slots} width={width} reduced={reduced} />
      {fx === 'namorados' && party === 'maushold' && (
        <PartyBanner reduced={reduced} storageKey="smearglepedia-coracoes"><HeartGarland /></PartyBanner>
      )}
    </>
  );
}

export default memo(ThemeFx);

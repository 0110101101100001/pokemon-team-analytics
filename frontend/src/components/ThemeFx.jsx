import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { fxFor, partyThemeFor } from '../theme/themes';
import { useActiveTheme } from '../theme/activeTheme';
import { useThemeFxEnabled } from '../theme/themeFxPreference';

/*
  Decorações animadas dos dez temas especiais (campo `fx` de THEMES). Montado uma vez no layout raiz; nos 16 temas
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
  // Os itens do menu, não a faixa dele (que estica até os botões).
  const blocks = [...slot.parentElement.querySelectorAll('.header-brand, .header-nav :is(a, button), .header-actions')]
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
 * Cauda de baleia: um elemento só. A cada volta (12–18s) sobe da onda em um vão livre sorteado, fica 1s e mergulha,
 * com três gotinhas. Sem vão livre (header estreito), a volta passa em branco.
 */
function WhaleTail() {
  const [cycle, setCycle] = useState(() => ({ key: 0, left: null, wait: 1 }));
  const random = useMemo(() => seeded(97), []);
  const next = (event) => {
    if (event.target !== event.currentTarget) return;
    const slot = event.currentTarget.closest('[data-fx-slot]');
    const spans = slot ? freeSpans(slot) : [];
    const span = spans.length ? spans[Math.floor(random() * spans.length)] : null;
    setCycle((current) => ({
      key: current.key + 1,
      left: span ? Math.round(span[0] + TAIL_MIN_GAP / 2 + random() * (span[1] - span[0] - TAIL_MIN_GAP)) : null,
      // A volta inteira (espera + 2,8s de animação) fica entre 12 e 18s.
      wait: between(random, 9.2, 15.2),
    }));
  };
  return (
    <span
      key={cycle.key}
      className="fx-tail"
      data-hidden={cycle.left === null || undefined}
      style={{ left: `${cycle.left ?? 0}px`, '--tail-wait': `${cycle.wait.toFixed(2)}s` }}
      onAnimationEnd={next}
    >
      <svg width="40" height="30" viewBox="0 0 40 30">
        <path d="M20 30 L18.4 15 C12 15 5 10 1 2 C8 6 14 7 20 10 C26 7 32 6 39 2 C35 10 28 15 21.6 15 Z" fill="#0a3550" />
      </svg>
      {[0, 1, 2].map((drop) => <span key={drop} className={`fx-drop fx-drop-${drop}`} />)}
    </span>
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

// Velas de alma em pé na borda de baixo do header; no celular, 3.
const CANDLES = [
  { left: 10, flicker: 1.6, delay: 0 },
  { left: 30, flicker: 1.9, delay: -0.7 },
  { left: 52, flicker: 1.4, delay: -1.1 },
  { left: 72, flicker: 1.8, delay: -0.4 },
  { left: 90, flicker: 1.5, delay: -0.9 },
];
const MOBILE_CANDLES = new Set([10, 52, 90]);

const CANDLE_MARGIN = 10;
const CANDLE_GAP = 28; // duas velas nunca mais perto que isto

/**
 * Vãos livres na altura das velas (13px acima e 12px abaixo da borda do encaixe): fora de qualquer coisa clicável ou
 * de leitura do header que cruze essa faixa, na linha de cima (logo, menu) ou na de baixo (busca, filtros).
 */
function candleSpans(slot) {
  const bar = slot.getBoundingClientRect();
  const header = slot.closest('header') ?? slot.parentElement;
  const top = bar.top - 16;
  const bottom = bar.top + 14;
  const blocks = [...header.querySelectorAll('.header-brand, .header-actions > *, a, button, input, select, img, [role="tab"]')]
    .filter((node) => !node.closest('.fx-root'))
    .map((node) => node.getBoundingClientRect())
    .filter((box) => box.width > 0 && box.bottom > top && box.top < bottom)
    .map((box) => [box.left - bar.left - CANDLE_MARGIN, box.right - bar.left + CANDLE_MARGIN])
    .sort((a, b) => a[0] - b[0]);
  const spans = [];
  let cursor = 0;
  for (const [start, end] of blocks) {
    if (start > cursor) spans.push([cursor, start]);
    cursor = Math.max(cursor, end);
  }
  if (bar.width > cursor) spans.push([cursor, bar.width]);
  return spans;
}

/** O ponto livre (fora da logo, do menu e dos botões) mais perto de `x`, em px; null sem vão nenhum. */
function nearestFree(spans, x) {
  let best = null;
  for (const [start, end] of spans) {
    const lo = start + 4;
    const hi = end - 4;
    if (hi < lo) continue;
    const point = Math.min(Math.max(x, lo), hi);
    if (best === null || Math.abs(point - x) < Math.abs(best - x)) best = point;
  }
  return best;
}

/**
 * As velas miram as posições do brief (10%, 30%, 52%, 72% e 90%) e escorregam para o vão livre mais perto, para não
 * ficar em cima da logo, do menu, da busca ou dos botões. Duas que caírem perto demais viram uma; sem vão, nenhuma.
 */
function Candles({ mobile }) {
  const anchor = useRef(null);
  // Antes de medir (e sem DOM), as posições do brief em %.
  const [lefts, setLefts] = useState(null);
  const targets = useMemo(() => CANDLES.filter((candle) => !mobile || MOBILE_CANDLES.has(candle.left)), [mobile]);
  useLayoutEffect(() => {
    const slot = anchor.current?.closest('[data-fx-slot]');
    if (!slot) return undefined;
    const place = () => {
      const spans = candleSpans(slot);
      const width = slot.getBoundingClientRect().width;
      const placed = [];
      setLefts(targets.map((candle) => {
        const point = nearestFree(spans, (candle.left / 100) * width);
        if (point === null || placed.some((other) => Math.abs(other - point) < CANDLE_GAP)) return null;
        placed.push(point);
        return point;
      }));
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(slot);
    return () => observer.disconnect();
  }, [targets]);
  return (
    <>
      <span ref={anchor} hidden />
      {targets.map((candle, index) => (lefts && lefts[index] == null ? null : (
        <span key={candle.left} className="fx-candle" style={{ left: lefts ? `${Math.round(lefts[index])}px` : `${candle.left}%` }}>
          <span className="fx-candle-halo" style={{ animationDuration: `${candle.flicker * 1.7}s`, animationDelay: `${candle.delay}s` }} />
          <span className="fx-candle-flame" style={{ animationDuration: `${candle.flicker}s`, animationDelay: `${candle.delay}s` }} />
          <span className="fx-candle-wax" />
        </span>
      )))}
    </>
  );
}

/**
 * Partículas de luz (subindo) ou poeira (caindo): um elemento por grão, em um trajeto só (sobe ou desce com deriva
 * lateral e opacidade no próprio keyframe), para caber no orçamento de animação.
 */
function Motes({ count, seed, kind, duration }) {
  const motes = useMemo(() => {
    const random = seeded(seed);
    return Array.from({ length: count }, (_, index) => {
      const time = between(random, ...duration);
      const size = kind === 'light' ? between(random, 2, 4) : between(random, 1, 2);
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
      className={kind === 'light' ? 'fx-mote' : 'fx-dust'}
      style={{ left: mote.left, width: mote.size, height: mote.size, '--drift': mote.drift, animationDuration: mote.time, animationDelay: mote.delay }}
    />
  ));
}
const LIGHT_TIME = [20, 35];
const DUST_TIME = [25, 40];

const RIBBON_MS = 6000;

/**
 * Só no dia de festa: um enfeite desce logo abaixo do header por 6s e sobe (a faixa "Parabéns" no aniversário, a
 * fileira de corações nos Dias dos Namorados). Uma vez por sessão, fixo (não empurra a página). Com movimento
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
    edge.push(<Candles key="candles" mobile={mobile} />);
    if (!reduced) {
      inside.push(<Motes key="motes" kind="light" count={many(6)} seed={101} duration={LIGHT_TIME} />);
      page = (
        <>
          <Motes kind="light" count={many(18)} seed={103} duration={LIGHT_TIME} />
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

function ThemeFx() {
  const theme = useActiveTheme();
  const enabled = useThemeFxEnabled();
  const reduced = useSyncExternalStore(subscribeReduced, readReduced);
  const width = useViewportWidth();
  const slots = useSlots();
  const fx = enabled ? fxFor(theme) : null;

  // O mar do Verão substitui a borda rasgada do header só enquanto a decoração está montada.
  useEffect(() => {
    if (fx !== 'verao') return undefined;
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

  useFavoriteBite(fx === 'namorados' && !reduced);

  if (!fx) return null;
  const party = partyThemeFor();
  return (
    <>
      <FxParts fx={fx} slots={slots} width={width} reduced={reduced} />
      {fx === 'aniversario' && party === 'heracross' && (
        <PartyBanner reduced={reduced} storageKey="smearglepedia-parabens"><span className="fx-ribbon">Parabéns</span></PartyBanner>
      )}
      {fx === 'namorados' && party === 'maushold' && (
        <PartyBanner reduced={reduced} storageKey="smearglepedia-coracoes"><HeartGarland /></PartyBanner>
      )}
    </>
  );
}

export default memo(ThemeFx);

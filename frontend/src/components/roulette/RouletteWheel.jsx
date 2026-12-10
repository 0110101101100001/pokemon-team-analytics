import { memo, useEffect, useId, useRef } from 'react';

// Medidas no viewBox de 200 × 200: aro de tinta, faixa de papel com os pinos e as fatias por dentro.
const RIM = 99;
const BAND = 96;
const RADIUS = 89;
const PEG_RADIUS = (BAND + RADIUS) / 2;
// Acima disso os nomes não cabem na fatia: a roda fica só com as cores dos tipos.
const MAX_LABELS = 40;
// Linha entre as fatias só enquanto elas têm largura para ela.
const MAX_DIVIDERS = 72;
// Com poucas fatias de Pokémon, o sprite vai na ponta de cada uma.
const MAX_SPRITES = 12;
// Pinos da faixa quando as fatias são finas demais para um pino em cada divisa.
const LOOSE_PEGS = 24;
const SPIN_MS = 4800;

const point = (angle, radius = RADIUS) => {
  const rad = (angle * Math.PI) / 180;
  return [radius * Math.sin(rad), -radius * Math.cos(rad)];
};
const pair = ([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`;

const slicePath = (start, end) =>
  `M0 0 L${pair(point(start))} A${RADIUS} ${RADIUS} 0 ${end - start > 180 ? 1 : 0} 1 ${pair(point(end))} Z`;

const shortLabel = (label, count) => {
  const max = count > 24 ? 10 : count > MAX_SPRITES ? 14 : 11;
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
};

const pegCount = (count) => (count > 1 && count <= MAX_LABELS ? count : LOOSE_PEGS);

/**
 * Sequências de fatias vizinhas da mesma cor como um arco só ({ key, color, start, end } em fatias): centenas de
 * fatias finas lado a lado deixam costuras de antialiasing que viram moiré.
 */
function colorRuns(items) {
  const runs = [];
  items.forEach((item, index) => {
    const last = runs[runs.length - 1];
    if (last && last.color === item.color) last.end = index + 1;
    else runs.push({ key: item.key, color: item.color, start: index, end: index + 1 });
  });
  return runs;
}

/** As fatias, desenhadas uma vez por lista (girar só muda o transform do contêiner). */
const WheelFace = memo(function WheelFace({ items, shadeId }) {
  const count = items.length;
  const slice = 360 / count;
  const labels = count <= MAX_LABELS;
  const sprites = count <= MAX_SPRITES && items.every((item) => item.sprite);
  const fontSize = count > 24 ? 6 : count > 12 ? 7.5 : 8.5;
  const pegs = pegCount(count);
  return (
    <>
      {count === 1 ? (
        <circle r={RADIUS} style={{ fill: items[0].color }} />
      ) : count > MAX_DIVIDERS ? colorRuns(items).map((run) => (
        run.end - run.start === count
          ? <circle key={run.key} r={RADIUS} style={{ fill: run.color }} />
          : <path key={run.key} d={slicePath(run.start * slice, run.end * slice)} style={{ fill: run.color }} />
      )) : items.map((item, index) => (
        <path
          key={item.key}
          d={slicePath(index * slice, (index + 1) * slice)}
          style={{ fill: item.color, stroke: 'var(--ink)' }}
          strokeWidth={0.7}
          strokeLinejoin="round"
        />
      ))}
      {/* Luz no miolo e borda mais escura: a roda ganha volume sem sombra a mais. */}
      <circle r={RADIUS} fill={`url(#${shadeId})`} />
      <circle r={RADIUS * 0.58} fill="none" style={{ stroke: 'var(--paper)' }} strokeOpacity={0.35} strokeWidth={0.6} strokeDasharray="1.5 2.5" />
      {labels && items.map((item, index) => {
        const middle = (index + 0.5) * slice;
        // Na metade direita o nome vai da borda para o centro de cabeça para baixo: lá ele é escrito ao contrário.
        const flipped = middle > 0 && middle < 180;
        return (
          <g key={item.key} transform={`rotate(${middle})`}>
            {sprites && (
              <image href={item.sprite} x={-13} y={-RADIUS + 1} width={26} height={26} style={{ imageRendering: 'pixelated' }} />
            )}
            <text
              transform={`translate(0 ${-RADIUS + (sprites ? 29 : 7)}) rotate(${flipped ? -90 : 90})`}
              textAnchor={flipped ? 'end' : 'start'}
              dominantBaseline="central"
              style={{ fill: item.textColor, fontSize }}
              className="font-reading font-semibold"
            >
              {shortLabel(item.label, count)}
            </text>
          </g>
        );
      })}
      {Array.from({ length: pegs }, (_, index) => {
        const [x, y] = point((index * 360) / pegs, PEG_RADIUS);
        return <circle key={index} cx={x} cy={y} r={1.9} style={{ fill: 'var(--ink)' }} />;
      })}
    </>
  );
});

/** Ângulo atual da roda (graus, sem voltas) pelo transform calculado no meio da transição. */
function currentAngle(node) {
  const matrix = new DOMMatrixReadOnly(getComputedStyle(node).transform);
  return ((Math.atan2(matrix.b, matrix.a) * 180) / Math.PI + 360) % 360;
}

/**
 * Roleta: `items` ({ key, label, color, textColor, sprite? }) em fatias iguais a partir do topo, onde fica o
 * ponteiro. `rotation` é o ângulo final (spinRotation); a troca anima o giro e chama `onSpinEnd` quando ele termina.
 * O ponteiro bate em cada pino que passa. `hub` é o que aparece no miolo, que não gira. Com movimento reduzido, a
 * roda vai direto ao fim.
 */
function RouletteWheel({ items, rotation, spinning, reducedMotion, onSpinEnd, label, hub = null }) {
  const shadeId = `${useId().replace(/:/g, '')}-luz`;
  const onSpinEndRef = useRef(onSpinEnd);
  onSpinEndRef.current = onSpinEnd;
  const wheelRef = useRef(null);
  const pointerRef = useRef(null);
  const pegs = pegCount(items.length);

  // O transitionend não dispara sem transição (movimento reduzido) nem com a aba escondida: o tempo garante o fim.
  useEffect(() => {
    if (!spinning) return undefined;
    const timer = setTimeout(() => onSpinEndRef.current(), reducedMotion ? 0 : SPIN_MS + 50);
    return () => clearTimeout(timer);
  }, [spinning, reducedMotion, rotation]);

  // A cada pino que cruza o topo, o ponteiro dá um tranco para trás e volta.
  useEffect(() => {
    const wheel = wheelRef.current;
    const pointer = pointerRef.current;
    if (!spinning || reducedMotion || !wheel || !pointer?.animate) return undefined;
    const spacing = 360 / pegs;
    let frame = 0;
    let last = Math.floor(currentAngle(wheel) / spacing);
    const step = () => {
      const now = Math.floor(currentAngle(wheel) / spacing);
      if (now !== last) {
        last = now;
        pointer.animate(
          [{ transform: 'rotate(-18deg)' }, { transform: 'rotate(0deg)' }],
          { duration: 140, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.3)' },
        );
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [spinning, reducedMotion, pegs]);

  return (
    <div className="mx-auto w-full max-w-[26rem] pt-4" role="img" aria-label={label}>
      <div className="relative aspect-square w-full">
        {/* A sombra fica fora da parte que gira: a sombra deslocada não roda junto. */}
        <div className="h-full w-full rounded-full shadow-hard-md">
          <div
            ref={wheelRef}
            className="h-full w-full"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning && !reducedMotion ? `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.7, 0.14, 1)` : 'none',
            }}
          >
            <svg viewBox="-100 -100 200 200" className="block h-full w-full" aria-hidden="true">
              <defs>
                <radialGradient id={shadeId}>
                  <stop offset="0%" style={{ stopColor: 'var(--paper)', stopOpacity: 0.28 }} />
                  <stop offset="55%" style={{ stopColor: 'var(--paper)', stopOpacity: 0 }} />
                  <stop offset="88%" style={{ stopColor: 'var(--ink)', stopOpacity: 0 }} />
                  <stop offset="100%" style={{ stopColor: 'var(--ink)', stopOpacity: 0.22 }} />
                </radialGradient>
              </defs>
              <circle r={RIM} style={{ fill: 'var(--ink)' }} />
              <circle r={BAND} style={{ fill: 'var(--paper)' }} />
              <circle r={RADIUS + 0.9} style={{ fill: 'var(--ink)' }} />
              <circle r={RADIUS} style={{ fill: 'var(--paper-2)' }} />
              {items.length > 0 && <WheelFace items={items} shadeId={shadeId} />}
            </svg>
          </div>
        </div>

        <div className="absolute left-1/2 top-1/2 flex h-[24%] w-[24%] -translate-x-1/2 -translate-y-1/2 items-center justify-center overflow-hidden rounded-full border-[2.5px] border-ink bg-paper shadow-hard-sm">
          {hub}
        </div>

        <svg
          ref={pointerRef}
          viewBox="-16 -16 32 46"
          className="absolute left-1/2 top-0 z-10 -ml-4 -mt-[18px] h-[46px] w-8"
          style={{ transformOrigin: '50% 35%' }}
          aria-hidden="true"
        >
          <path
            d="M0 27 C-3 20 -13 12 -13 0 A13 13 0 1 1 13 0 C13 12 3 20 0 27 Z"
            style={{ fill: 'var(--accent-fill)', stroke: 'var(--ink)' }}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
          <circle r={4.5} style={{ fill: 'var(--paper)', stroke: 'var(--ink)' }} strokeWidth={1.8} />
        </svg>
      </div>
    </div>
  );
}

export default memo(RouletteWheel);

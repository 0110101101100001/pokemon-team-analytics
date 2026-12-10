import { memo, useEffect, useRef } from 'react';

const RADIUS = 96;
// Acima disso os nomes não cabem na fatia: a roda fica só com as cores dos tipos.
const MAX_LABELS = 40;
// Linha entre as fatias só enquanto elas têm largura para ela.
const MAX_DIVIDERS = 72;
const SPIN_MS = 4800;

const point = (angle, radius = RADIUS) => {
  const rad = (angle * Math.PI) / 180;
  return `${(radius * Math.sin(rad)).toFixed(3)} ${(-radius * Math.cos(rad)).toFixed(3)}`;
};

const slicePath = (start, end) =>
  `M0 0 L${point(start)} A${RADIUS} ${RADIUS} 0 ${end - start > 180 ? 1 : 0} 1 ${point(end)} Z`;

const shortLabel = (label, count) => {
  const max = count > 24 ? 10 : 14;
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
};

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
const WheelFace = memo(function WheelFace({ items }) {
  const count = items.length;
  const slice = 360 / count;
  const labels = count <= MAX_LABELS;
  const fontSize = count > 24 ? 6 : count > 12 ? 7.5 : 9;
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
          strokeWidth={0.6}
        />
      ))}
      {labels && items.map((item, index) => {
        const middle = (index + 0.5) * slice;
        // Na metade direita o nome vai da borda para o centro de cabeça para baixo: lá ele é escrito ao contrário.
        const flipped = middle > 0 && middle < 180;
        return (
          <text
            key={item.key}
            transform={`rotate(${middle}) translate(0 ${-RADIUS + 7}) rotate(${flipped ? -90 : 90})`}
            textAnchor={flipped ? 'end' : 'start'}
            dominantBaseline="central"
            style={{ fill: item.textColor, fontSize }}
            className="font-reading font-semibold"
          >
            {shortLabel(item.label, count)}
          </text>
        );
      })}
    </>
  );
});

/**
 * Roleta: `items` ({ key, label, color, textColor }) em fatias iguais a partir do topo, onde fica a seta.
 * `rotation` é o ângulo final (spinRotation); a troca anima o giro e chama `onSpinEnd` quando ele termina.
 * Com movimento reduzido, a roda vai direto ao fim.
 */
function RouletteWheel({ items, rotation, spinning, reducedMotion, onSpinEnd, label }) {
  const onSpinEndRef = useRef(onSpinEnd);
  onSpinEndRef.current = onSpinEnd;

  // O transitionend não dispara sem transição (movimento reduzido) nem com a aba escondida: o tempo garante o fim.
  useEffect(() => {
    if (!spinning) return undefined;
    const timer = setTimeout(() => onSpinEndRef.current(), reducedMotion ? 0 : SPIN_MS + 50);
    return () => clearTimeout(timer);
  }, [spinning, reducedMotion, rotation]);

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[26rem]" role="img" aria-label={label}>
      <svg viewBox="-12 -16 24 20" className="absolute left-1/2 top-0 z-10 h-7 w-8 -translate-x-1/2 -translate-y-1" aria-hidden="true">
        <path d="M-9 -14 L9 -14 L0 2 Z" style={{ fill: 'var(--ink)', stroke: 'var(--paper)' }} strokeWidth={1.5} strokeLinejoin="round" />
      </svg>
      {/* Contorno e sombra fora da parte que gira: a sombra deslocada não roda junto. */}
      <div className="h-full w-full overflow-hidden rounded-full border-2 border-ink shadow-hard-md">
      <div
        className="h-full w-full"
        style={{
          transform: `rotate(${rotation}deg)`,
          transition: spinning && !reducedMotion ? `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.7, 0.14, 1)` : 'none',
        }}
      >
        <svg viewBox={`${-RADIUS} ${-RADIUS} ${RADIUS * 2} ${RADIUS * 2}`} className="block h-full w-full" aria-hidden="true">
          <circle r={RADIUS} style={{ fill: 'var(--paper-2)' }} />
          {items.length > 0 && <WheelFace items={items} />}
          <circle r={9} style={{ fill: 'var(--paper)', stroke: 'var(--ink)' }} strokeWidth={1.5} />
        </svg>
      </div>
      </div>
    </div>
  );
}

export default memo(RouletteWheel);

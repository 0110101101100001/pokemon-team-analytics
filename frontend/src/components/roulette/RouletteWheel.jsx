import { memo, useEffect, useRef } from 'react';

// Medidas no viewBox de 200 × 200. Contorno e divisas em px de tela (vector-effect), iguais em qualquer largura.
const RADIUS = 98;
const RIM_PX = 2.5;
const DIVIDER_PX = 1.75;
// Acima disso os nomes não cabem na fatia: a roda fica só com as cores dos tipos.
const MAX_LABELS = 40;
// Divisa entre as fatias só enquanto elas têm largura para ela.
const MAX_DIVIDERS = 72;
// Com poucas fatias de Pokémon, o sprite vai na ponta de cada uma.
const MAX_SPRITES = 12;
const SPIN_MS = 4800;
// Movimento reduzido: sem voltas, só um deslize curto até a fatia.
const REDUCED_MS = 300;

const point = (angle, radius = RADIUS) => {
  const rad = (angle * Math.PI) / 180;
  return `${(radius * Math.sin(rad)).toFixed(3)} ${(-radius * Math.cos(rad)).toFixed(3)}`;
};

const slicePath = (start, end) =>
  `M0 0 L${point(start)} A${RADIUS} ${RADIUS} 0 ${end - start > 180 ? 1 : 0} 1 ${point(end)} Z`;

const shortLabel = (label, count) => {
  const max = count > 24 ? 10 : count > MAX_SPRITES ? 12 : 11;
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
};

// Os nomes ficam centrados na faixa entre o miolo (raio 26) e o aro, todos à mesma distância do centro; com
// sprites, a faixa termina antes deles.
const LABEL_CENTER = (30 + RADIUS - 6) / 2;
const LABEL_CENTER_WITH_SPRITE = (30 + RADIUS - 26) / 2;
// 13–14px na roda de 26rem; desce junto com a roda no celular.
const fontSizeFor = (count) => (count > 24 ? 5 : 7);

const separator = { stroke: 'var(--surface)' };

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

/**
 * As fatias, chapadas, separadas por uma linha da cor do card. `restAngle` é onde a roda vai parar: o nome lê de
 * dentro para fora na metade direita da tela e é virado na esquerda, para nunca ficar de cabeça para baixo parado.
 * Todos ficam centrados no mesmo raio.
 */
const WheelFace = memo(function WheelFace({ items, restAngle }) {
  const count = items.length;
  const slice = 360 / count;
  const labels = count <= MAX_LABELS;
  const sprites = count <= MAX_SPRITES && items.every((item) => item.sprite);
  const fontSize = fontSizeFor(count);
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
          style={{ fill: item.color, ...separator }}
          strokeWidth={DIVIDER_PX}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {labels && items.map((item, index) => {
        const middle = (index + 0.5) * slice;
        const screen = (((middle + restAngle) % 360) + 360) % 360;
        const flipped = screen > 180;
        return (
          <g key={item.key} transform={`rotate(${middle})`}>
            {sprites && (
              <image href={item.sprite} x={-12} y={-RADIUS + 1} width={24} height={24} style={{ imageRendering: 'pixelated' }} />
            )}
            <text
              transform={`translate(0 ${-(sprites ? LABEL_CENTER_WITH_SPRITE : LABEL_CENTER)}) rotate(${flipped ? 90 : -90})`}
              textAnchor="middle"
              dominantBaseline="central"
              style={{ fill: item.textColor, fontSize }}
              className="font-serif font-semibold"
            >
              {shortLabel(item.label, count)}
            </text>
          </g>
        );
      })}
    </>
  );
});

/**
 * Roleta: `items` ({ key, label, color, textColor, sprite? }) em fatias iguais a partir do topo, onde fica o
 * ponteiro. `rotation` é o ângulo final (spinRotation); a troca anima o giro e chama `onSpinEnd` quando ele termina.
 * `hub` é o miolo, que não gira. Com movimento reduzido, a roda desliza rápido até a fatia, sem voltas.
 */
function RouletteWheel({ items, rotation, spinning, reducedMotion, onSpinEnd, label, hub = null }) {
  const onSpinEndRef = useRef(onSpinEnd);
  onSpinEndRef.current = onSpinEnd;

  // O transitionend não dispara sem transição (movimento reduzido) nem com a aba escondida: o tempo garante o fim.
  useEffect(() => {
    if (!spinning) return undefined;
    const timer = setTimeout(() => onSpinEndRef.current(), (reducedMotion ? REDUCED_MS : SPIN_MS) + 50);
    return () => clearTimeout(timer);
  }, [spinning, reducedMotion, rotation]);

  return (
    <div className="mx-auto w-full max-w-[26rem] pt-3">
      <div className="relative aspect-square w-full">
        {/*
          Recorte redondo em volta do que gira: girado, o quadrado ocupa até √2 da largura na diagonal e, sem ele,
          alarga a página no celular (rolagem lateral e layout pulando durante o giro).
        */}
        <div className="h-full w-full overflow-hidden rounded-full [contain:paint]">
          <div
            role="img"
            aria-label={label}
            className="h-full w-full"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? `transform ${reducedMotion ? REDUCED_MS : SPIN_MS}ms cubic-bezier(0.15, 0.65, 0.2, 1)` : 'none',
            }}
          >
            <svg viewBox="-100 -100 200 200" className="block h-full w-full" aria-hidden="true">
              <circle r={RADIUS} style={{ fill: 'var(--surface-2)' }} />
              {items.length > 0 && <WheelFace items={items} restAngle={rotation % 360} />}
              <circle r={RADIUS} fill="none" style={{ stroke: 'var(--ink)' }} strokeWidth={RIM_PX} vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
        </div>

        {hub && (
          <div className="absolute left-1/2 top-1/2 h-[26%] w-[26%] -translate-x-1/2 -translate-y-1/2">{hub}</div>
        )}

        {/* Ponteiro: triângulo de tinta encostado no aro. */}
        <svg viewBox="-10 0 20 16" className="absolute left-1/2 top-0 z-10 -ml-[11px] -mt-3 h-[18px] w-[22px]" aria-hidden="true">
          <path d="M-10 0 L10 0 L0 16 Z" style={{ fill: 'var(--ink)' }} />
        </svg>
      </div>
    </div>
  );
}

export default memo(RouletteWheel);

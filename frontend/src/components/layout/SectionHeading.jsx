import { BrushHighlight, InkRule } from '../InkDecor';
import { useHashPath } from '../../hooks/useHashPath';
import { sectionFromPath } from '../../navigation/sections';
import InfoTip from '../InfoTip';

/**
 * Cabeçalho de página: o título da aba sobre uma pincelada de tinta, o subtítulo logo abaixo (contagem de
 * resultados ou a descrição da aba), um bloco opcional à direita e a pincelada que fecha o cabeçalho.
 * A tinta é a da aba aberta. `rule={false}` tira a pincelada final (a Pokédex põe a barra de gerações no lugar).
 * `asideBesideTitle`: no celular o bloco da direita fica na linha do título (rolando na horizontal, se não couber) e o
 * subtítulo desce para a linha de baixo; poupa uma faixa inteira antes do conteúdo (a Pokédex usa).
 * `hint`: a dica da aba ("Toque em…"). Do sm em diante é o carimbo à direita; no celular, um "i" no fim do subtítulo,
 * para não ocupar uma faixa só dela.
 */
export default function SectionHeading({ title, subtitle, aside, hint, rule = true, wideSubtitle = false, asideBesideTitle = false }) {
  const pigment = sectionFromPath(useHashPath()).pigment;
  const side = aside ?? (hint && <span className={`${HEADING_PILL_CLASS} max-sm:hidden`}>{hint}</span>);
  const beside = asideBesideTitle && side;
  return (
    <div>
      <div
        className={`flex flex-col justify-between gap-2.5 px-1 sm:flex-row sm:items-end sm:gap-4 ${
          beside ? 'max-sm:grid max-sm:grid-cols-[auto_minmax(0,1fr)] max-sm:items-center max-sm:gap-x-2 max-sm:gap-y-0.5' : ''
        }`}
      >
        <div className={beside ? 'max-sm:contents' : ''}>
          <h2 className="relative isolate inline-block font-serif text-[clamp(1.4rem,6.5vw,1.75rem)] font-black leading-tight tracking-tight text-ink max-sm:justify-self-start sm:text-4xl">
            <BrushHighlight color={pigment} />
            {title}
          </h2>
          {(subtitle || hint) && (
            <p className={`mt-1.5 text-sm text-brown ${wideSubtitle ? '' : 'max-w-prose'} ${beside ? 'max-sm:col-span-2 max-sm:row-start-2 max-sm:mt-0 max-sm:min-w-0' : ''}`}>
              {subtitle}
              {hint && (
                <span className="ml-1.5 inline-flex align-middle sm:hidden">
                  <InfoTip label="Dica desta aba" text={hint} />
                </span>
              )}
            </p>
          )}
        </div>
        {side && (
          <div className={`min-w-0 self-stretch sm:self-auto ${beside ? 'max-sm:col-start-2 max-sm:row-start-1 max-sm:self-center' : ''} ${hint && !aside ? 'max-sm:hidden' : ''}`}>{side}</div>
        )}
      </div>
      {rule && <InkRule className="mt-3" wash={pigment} />}
    </div>
  );
}

/**
 * Contagem do subtítulo, igual em todas as abas: o número em destaque, a palavra no singular ou plural e, com uma
 * busca, o termo entre aspas. Ex.: <ResultCount count={3} singular="golpe" plural="golpes" query="thunder" />.
 */
export function ResultCount({ count, singular, plural, query = '' }) {
  const term = query.trim();
  return (
    <>
      <span className="font-mono font-semibold tabular-nums text-ink">{count}</span> {count === 1 ? singular : plural}
      {term && <> para <span className="font-serif italic">“{term}”</span></>}
    </>
  );
}

// Carimbo do cabeçalho: contorno ocre escuro, reto, na serifa de leitura em itálico. O fundo é o da página, liso:
// sem ele a trama de pontos passava atrás do texto e o contraste caía abaixo de 4,5:1 no Wailord.
export const HEADING_PILL_CLASS =
  'inline-flex items-center rounded-sm border-[1.5px] border-ochre-deep bg-bg px-2.5 py-1 font-reading text-sm italic leading-none text-ochre-deep';

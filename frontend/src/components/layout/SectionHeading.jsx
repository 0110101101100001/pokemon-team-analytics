import { BrushHighlight } from '../InkDecor';
import { useHashPath } from '../../hooks/useHashPath';
import { sectionFromPath } from '../../navigation/sections';

/**
 * Cabeçalho de página: o título da aba sobre uma pincelada na tinta da aba, o subtítulo logo abaixo (contagem de
 * resultados ou a descrição da aba) e um bloco opcional à direita.
 * `asideBesideTitle`: no celular título e bloco da direita dividem uma linha que quebra (flex-wrap). O título mantém
 * a largura dele; o bloco vai para a direita (ml-auto) e, se não couber ao lado do título, desce inteiro para a
 * linha de baixo, ainda à direita, sem nunca passar por cima do título. O subtítulo fica sempre na própria linha,
 * abaixo dos dois (basis-full, por último). Poupa uma faixa inteira antes do conteúdo (a Pokédex usa).
 */
export default function SectionHeading({ title, subtitle, aside, wideSubtitle = false, asideBesideTitle = false }) {
  const pigment = sectionFromPath(useHashPath()).pigment;
  const beside = asideBesideTitle && aside;
  return (
    <div
      className={`flex flex-col justify-between gap-2.5 px-1 sm:flex-row sm:items-end sm:gap-4 ${
        beside ? 'max-sm:flex-row max-sm:flex-wrap max-sm:items-center max-sm:gap-x-2 max-sm:gap-y-1' : ''
      }`}
    >
      <div className={beside ? 'max-sm:contents' : ''}>
        <h1
          className={`relative isolate inline-block font-serif text-[clamp(1.4rem,6.5vw,1.75rem)] font-black leading-tight tracking-tight text-ink sm:text-4xl ${
            beside ? 'max-sm:min-w-0 max-sm:shrink-0' : ''
          }`}
        >
          <BrushHighlight color={pigment} />
          {title}
        </h1>
        {subtitle && (
          <p className={`mt-1.5 text-sm text-brown ${wideSubtitle ? '' : 'max-w-prose'} ${beside ? 'max-sm:order-last max-sm:mt-0 max-sm:min-w-0 max-sm:basis-full' : ''}`}>
            {subtitle}
          </p>
        )}
      </div>
      {aside && (
        <div
          data-heading-aside
          className={`min-w-0 self-stretch sm:self-auto ${beside ? 'max-sm:ml-auto max-sm:shrink-0 max-sm:self-center' : ''}`}
        >
          {aside}
        </div>
      )}
    </div>
  );
}

/**
 * Contagem do subtítulo, igual em todas as abas: o número em destaque, a palavra no singular ou plural e, com uma
 * busca, o termo entre aspas. Ex.: <ResultCount count={3} singular="golpe" plural="golpes" query="thunder" />.
 * Com `total`, vira "3 de 834 golpes" (a palavra concorda com o total).
 */
export function ResultCount({ count, total, singular, plural, query = '' }) {
  const term = query.trim();
  const counted = total ?? count;
  // "834 de 834 golpes" sem filtro nenhum só repete o número: o total aparece quando a lista está filtrada.
  const filtered = total != null && count !== total;
  return (
    <>
      <span className="font-semibold tabular-nums text-ink">{count}</span>
      {filtered && <> de <span className="tabular-nums">{total}</span></>}
      {' '}{counted === 1 ? singular : plural}
      {term && <> para <span className="font-serif italic">“{term}”</span></>}
    </>
  );
}

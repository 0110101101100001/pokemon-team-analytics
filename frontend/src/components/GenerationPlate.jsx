import { memo } from 'react';
import { GENERATION_PLATES, GENERATION_STARTERS, REGION_STARTERS } from '../copy/generationPlates';
import { thumbnailSpriteUrl } from '../services/api';

/**
 * Placa de abertura de uma geração na grade da Pokédex Nacional (uma linha da lista virtualizada): "Geração 1", a
 * região, quantos Pokémon e, se houver, a frase de copy/generationPlates.js, com um fio fino embaixo. Na mesma linha,
 * à direita, os três iniciais da geração em silhueta. No celular, uma linha só e sem as silhuetas.
 */
function GenerationPlate({ generation, region, count, unit = 'Pokémon', blurb: showBlurb = true, as: Tag = 'section', className = '' }) {
  const blurb = showBlurb ? GENERATION_PLATES[generation]?.blurb : null;
  // Em Rumo à Liga a placa vai dentro da seção da região: vira um div, sem rótulo próprio.
  const landmark = Tag === 'section' ? { 'aria-label': `Geração ${generation}: ${region}` } : {};
  return (
    <Tag {...landmark} className={`border-b border-ink/15 pb-2 ${className}`}>
      <div className="flex items-end gap-4">
        <h2 className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <span className="font-serif text-xl font-black leading-none tracking-tight text-ink sm:text-2xl">
            Geração <span className="font-mono tabular-nums">{generation}</span>
          </span>
          <span className="font-reading text-base text-ink-soft sm:text-lg">{region}</span>
          <span className="font-reading text-sm text-muted max-sm:hidden">
            <span aria-hidden="true">· </span><span className="font-mono tabular-nums text-ink">{count}</span> {unit}
          </span>
        </h2>
        <div aria-hidden="true" className="pointer-events-none flex shrink-0 items-end pl-3.5 max-sm:hidden">
          {(REGION_STARTERS[region] ?? GENERATION_STARTERS[generation] ?? []).map((id) => (
            <span key={id} className="plate-silhouette" style={{ '--silhouette': `url(${thumbnailSpriteUrl(id)})` }} />
          ))}
        </div>
      </div>
      {blurb && <p className="mt-1 max-w-prose font-reading text-sm text-ink-soft max-sm:hidden">{blurb}</p>}
    </Tag>
  );
}

export default memo(GenerationPlate);

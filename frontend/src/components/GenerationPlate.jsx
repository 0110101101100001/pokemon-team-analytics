import { memo } from 'react';
import { GENERATION_PLATES, GENERATION_STARTERS } from '../copy/generationPlates';
import { thumbnailSpriteUrl } from '../services/api';

const dexNumber = (number) => String(number).padStart(4, '0');

/**
 * Placa de abertura de uma geração na grade da Pokédex Nacional (uma linha da lista virtualizada): "Geração 1", a
 * região, a faixa de números, quantos Pokémon e, se houver, a frase de copy/generationPlates.js. À direita, os três
 * iniciais em silhueta de tinta: o próprio sprite da PokéAPI como máscara (sem desenhar nenhum Pokémon), 1× e pixelado.
 * Embaixo, uma pincelada no --accent. No celular, uma linha só e sem as silhuetas.
 */
function GenerationPlate({ generation, region, first, last, count }) {
  const blurb = GENERATION_PLATES[generation]?.blurb;
  return (
    <section aria-label={`Geração ${generation}: ${region}`} className="generation-plate relative isolate flex items-end gap-4 pb-3 sm:min-h-[120px]">
      <div className="min-w-0 flex-1">
        <h3 className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <span className="font-serif text-xl font-black leading-none tracking-tight text-ink sm:text-[2.5rem]">
            Geração <span className="font-mono tabular-nums">{generation}</span>
          </span>
          <span className="font-reading text-base italic text-ink-soft sm:text-xl">{region}</span>
        </h3>
        <p className="mt-1 font-reading text-sm text-muted max-sm:hidden">
          <span className="font-mono tabular-nums text-ink">Nº {dexNumber(first)}–{dexNumber(last)}</span>
          {' · '}
          <span className="font-mono tabular-nums text-ink">{count}</span> Pokémon
        </p>
        {blurb && <p className="mt-1 max-w-prose font-reading text-sm italic text-ink-soft max-sm:hidden">{blurb}</p>}
      </div>
      <div aria-hidden="true" className="pointer-events-none flex shrink-0 items-end max-sm:hidden">
        {(GENERATION_STARTERS[generation] ?? []).map((id) => (
          <span key={id} className="plate-silhouette" style={{ '--silhouette': `url(${thumbnailSpriteUrl(id)})` }} />
        ))}
      </div>
      <span aria-hidden="true" className="plate-brush" />
    </section>
  );
}

export default memo(GenerationPlate);

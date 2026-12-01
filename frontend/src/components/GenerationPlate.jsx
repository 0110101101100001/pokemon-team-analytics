import { memo } from 'react';
import { GENERATION_PLATES } from '../copy/generationPlates';

/**
 * Placa de abertura de uma geração na grade da Pokédex Nacional (uma linha da lista virtualizada): "Geração 1", a
 * região, quantos Pokémon e, se houver, a frase de copy/generationPlates.js, com um fio fino embaixo. No celular, uma
 * linha só.
 */
function GenerationPlate({ generation, region, count }) {
  const blurb = GENERATION_PLATES[generation]?.blurb;
  return (
    <section aria-label={`Geração ${generation}: ${region}`} className="border-b border-ink/15 pb-2">
      <h3 className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <span className="font-serif text-xl font-black leading-none tracking-tight text-ink sm:text-2xl">
          Geração <span className="font-mono tabular-nums">{generation}</span>
        </span>
        <span className="font-reading text-base text-ink-soft sm:text-lg">{region}</span>
        <span className="font-reading text-sm text-muted max-sm:hidden">
          <span className="font-mono tabular-nums text-ink">{count}</span> Pokémon
        </span>
      </h3>
      {blurb && <p className="mt-1 max-w-prose font-reading text-sm text-ink-soft max-sm:hidden">{blurb}</p>}
    </section>
  );
}

export default memo(GenerationPlate);

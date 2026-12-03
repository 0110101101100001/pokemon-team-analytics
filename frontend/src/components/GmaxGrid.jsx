import { memo, useState } from 'react';
import PokemonTypeBadge from './PokemonTypeBadge';
import EmptyState from './EmptyState';
import { thumbnailSpriteUrl } from '../services/api';
import { formatSlug } from '../utils/filters';
import { formatHeight } from '../utils/units';
import { typeLabel } from '../i18n/labels';
import { usePreferences } from '../preferences/usePreferences';

const LABEL = 'block text-xs font-semibold text-umber';
const LINK = 'cursor-pointer rounded-sm text-left font-semibold underline-offset-4 transition-colors hover:text-olive-ink hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';

// "toxtricity-low-key-gmax" → "Toxtricity Low Key Gigantamax".
const formLabel = (name) => `${formatSlug(name.replace(/-gmax$/, ''))} Gigantamax`;

// Se o sprite da forma faltar no repositório da PokéAPI, entra o da forma base.
function GmaxSprite({ id, baseId }) {
  const [failed, setFailed] = useState(false);
  return (
    <img
      src={thumbnailSpriteUrl(failed && baseId ? baseId : id)}
      alt=""
      width={64}
      height={64}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="h-16 w-16 shrink-0 object-contain [image-rendering:pixelated]"
    />
  );
}

function GmaxCard({ form, baseEntry, units, onSelectPokemon }) {
  const { move } = form;
  const label = formLabel(form.name);
  // A forma Gigantamax não tem ficha própria: o sprite e o nome abrem a da forma base, onde fica o golpe G-Max.
  const open = baseEntry ? () => onSelectPokemon(baseEntry.name) : null;
  return (
    <li className="paper-card flex flex-col gap-3 p-4">
      <header className="flex items-center gap-3">
        {open ? (
          <button
            type="button"
            onClick={open}
            aria-label={`Abrir a ficha de ${formatSlug(form.base)}`}
            className="shrink-0 cursor-pointer rounded-sm transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
          >
            <GmaxSprite id={form.id} baseId={baseEntry.id} />
          </button>
        ) : (
          <GmaxSprite id={form.id} />
        )}
        <div className="min-w-0">
          <h3 className="truncate font-serif text-lg font-black tracking-tight text-ink" title={label}>{label}</h3>
          {open ? (
            <button type="button" onClick={open} className={`${LINK} text-xs text-ink-soft`}>de {formatSlug(form.base)}</button>
          ) : (
            <span className="text-xs text-ink-soft">de {formatSlug(form.base)}</span>
          )}
          <span className="mt-0.5 block text-xs text-umber">8ª geração · Sword / Shield</span>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <span className={LABEL}>Tipos</span>
          <div className="mt-1 flex flex-wrap gap-1">
            {(baseEntry?.types ?? []).map((type) => <PokemonTypeBadge key={type} type={type} />)}
          </div>
        </div>
        <div>
          <span className={LABEL}>Altura</span>
          {/* A altura de uma forma Gigantamax é um mínimo: o jogo mostra "mais de X m". */}
          <span className="text-xs font-bold text-ink">mais de {formatHeight(form.height / 10, units)}</span>
        </div>
      </div>

      {move && (
        <div className="rounded-md border border-ink/12 bg-paper p-3">
          <span className={LABEL}>Golpe exclusivo</span>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="font-serif text-base font-black tracking-tight text-ink">{move.name}</span>
            <PokemonTypeBadge type={move.type} />
          </div>
          <p className="mt-1.5 font-reading text-sm text-ink">{move.effect}</p>
          <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
            <div>
              <dt className={LABEL}>Poder</dt>
              <dd className="font-bold text-ink">{move.power ? `${move.power}, fixo` : 'O do golpe Max'}</dd>
            </div>
            <div>
              <dt className={LABEL}>Substitui</dt>
              <dd className="font-bold text-ink">o golpe Max de {typeLabel(move.type)}</dd>
            </div>
          </dl>
        </div>
      )}
    </li>
  );
}

/**
 * Grade das formas Gigantamax (botão Gigantamax dos filtros avançados da Pokédex): tipos, altura e o golpe G-Max de
 * cada uma. O sprite e o nome abrem a ficha da forma base.
 */
function GmaxGrid({ forms, resolveBase, onSelectPokemon, onClearFilters }) {
  const { values } = usePreferences();
  if (forms.length === 0) {
    return <EmptyState copy="gmax" action={onClearFilters && { onClick: onClearFilters }} />;
  }
  return (
    <>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {forms.map((form) => (
          <GmaxCard key={form.name} form={form} baseEntry={resolveBase(form.base)} units={values.units} onSelectPokemon={onSelectPokemon} />
        ))}
      </ul>
      <p className="mt-4 font-reading text-sm text-ink-soft">
        Só em Sword e Shield, durante os 3 turnos de Dynamax, e só para quem tem o Fator Gigantamax. A categoria do golpe
        G-Max (física ou especial) é a do golpe base.
      </p>
    </>
  );
}

export default memo(GmaxGrid);

import { memo } from 'react';
import { Plus, X } from 'lucide-react';
import PokemonTypeBadge from '../PokemonTypeBadge';
import { thumbnailSpriteUrl } from '../../services/api';
import { formatSlug } from '../../utils/filters';
import { TEAM_SIZE } from '../../utils/teamScore';

const SLOTS = Array.from({ length: TEAM_SIZE }, (_, index) => index);

const TeamSlot = memo(function TeamSlot({ pokemon, selected, onSelect, onRemove, onAdd, position }) {
  if (!pokemon) {
    return (
      // Vaga livre: o "+" leva à busca de Pokémon. Baixa com o time vazio; em uma linha com Pokémon, estica até os cards.
      <li className="h-full min-h-14">
        <button
          type="button"
          onClick={onAdd}
          aria-label={`Vaga ${position} livre: adicionar Pokémon`}
          data-empty-slot
          className="flex h-full min-h-14 w-full cursor-pointer items-center justify-center rounded-sketch border-2 border-dashed border-muted/30 text-muted transition-colors hover:border-ink/60 hover:bg-surface/60 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
        >
          <Plus className="h-6 w-6" aria-hidden="true" />
        </button>
      </li>
    );
  }

  const name = formatSlug(pokemon.name);
  return (
    <li className="relative">
      <button
        type="button"
        onClick={() => onSelect(pokemon.id)}
        aria-pressed={selected}
        aria-label={`Editar ${name}`}
        className={`relative flex h-28 w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-sketch border bg-surface/80 px-1 transition-[box-shadow,border-color] focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt ${
          selected ? 'border-ink shadow-card' : 'border-ink/25 shadow-card hover:border-ink/60 hover:shadow-[3px_3px_0_color-mix(in_srgb,var(--shadow-base)_15%,transparent),0_8px_18px_-8px_color-mix(in_srgb,var(--accent)_55%,transparent)]'
        }`}
      >
        <img src={thumbnailSpriteUrl(pokemon.id)} alt="" width={48} height={48} loading="lazy" decoding="async" className="h-12 w-12 object-contain" />
        <span className="w-full truncate text-center font-reading text-xs font-semibold text-ink">{name}</span>
        <span className="flex gap-0.5">
          {pokemon.types.map((type) => <PokemonTypeBadge key={type} type={type} className="!px-1.5 !text-xs" />)}
        </span>
      </button>
      <button
        type="button"
        onClick={() => onRemove(pokemon.id)}
        aria-label={`Remover ${name}`}
        className="absolute right-1 top-1 cursor-pointer rounded-full p-1 text-muted/60 transition-colors hover:bg-danger/15 hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </li>
  );
});

function TeamSlots({ team, selectedId, onSelect, onRemove, onAdd }) {
  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
      {SLOTS.map((index) => (
        <TeamSlot
          key={team[index]?.id ?? `empty-${index}`}
          pokemon={team[index]}
          selected={team[index]?.id === selectedId}
          onSelect={onSelect}
          onRemove={onRemove}
          onAdd={onAdd}
          position={index + 1}
        />
      ))}
    </ul>
  );
}

export default memo(TeamSlots);

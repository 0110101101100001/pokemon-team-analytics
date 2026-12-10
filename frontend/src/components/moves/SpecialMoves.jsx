import { memo, useMemo } from 'react';
import SpecialMoveCard from './SpecialMoveCard';
import CategoryLabel from './CategoryLabel';
import { GMAX_MOVE_LIST } from '../../data/gmaxMoves';
import { MAX_MOVES } from '../../data/maxMoves';
import { EXCLUSIVE_Z_MOVES, GENERIC_Z_MOVES } from '../../data/zMoves';
import { resolveTrainerPokemon } from '../../utils/trainers';
import EmptyState from '../EmptyState';
import { createTextMatcher } from '../../utils/textMatch';
import MechanicIcon from '../MechanicIcon';

const GRID = 'grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3';
const BY_BASE_POWER = 'Pelo golpe base';

/** Os golpes especiais de cada aba, filtrados por nome e tipo: `max` (Max e G-Max) ou `z` (exclusivos e por tipo). */
export function specialMovesOf(kind, { term, type }) {
  const matches = createTextMatcher(term);
  const keep = (list) => list.filter((move) => (!type || move.type === type) && matches(move.name));
  return kind === 'max'
    ? { first: keep(GMAX_MOVE_LIST), second: keep(MAX_MOVES) }
    : { first: keep(EXCLUSIVE_Z_MOVES), second: keep(GENERIC_Z_MOVES) };
}

// Formas fora da grade (Gigantamax, Pikachu de boné) aparecem pela entrada mais próxima da Pokédex.
function usersOf(names, entryByName) {
  const entries = names
    .map((name) => resolveTrainerPokemon(entryByName, name.replace(/-gmax$/, '')))
    .filter(Boolean);
  return [...new Map(entries.map((entry) => [entry.name, entry])).values()];
}

function Group({ title, note, mechanic, children }) {
  return (
    <section className="space-y-3">
      <header>
        <h3 className="section-title !mb-0 flex items-center gap-2">
          <MechanicIcon mechanic={mechanic} className="h-7 w-7" />
          {title}
        </h3>
        {note && <p className="font-reading text-sm text-brown">{note}</p>}
      </header>
      <div className={GRID}>{children}</div>
    </section>
  );
}

/** As abas "Dynamax / G-Max" e "Golpes Z" da seção Golpes. */
function SpecialMoves({ kind, filters, entryByName, onSelectPokemon, onClearFilters }) {
  const { first, second } = useMemo(() => specialMovesOf(kind, filters), [kind, filters]);

  if (first.length + second.length === 0) {
    return <EmptyState copy="specialMoves" action={onClearFilters && { onClick: onClearFilters }} />;
  }

  if (kind === 'max') {
    return (
      <div className="space-y-8">
        {/* Os golpes Max, que qualquer Pokémon usa, vêm antes; os G-Max exclusivos, por último. */}
        {second.length > 0 && (
          <Group title="Golpes Max" mechanic="dynamax" note="Qualquer Pokémon em Dynamax: o golpe de dano de cada tipo vira o golpe Max desse tipo.">
            {second.map((move) => (
              <SpecialMoveCard
                key={move.name}
                name={move.name}
                type={move.type}
                effect={move.effect}
                facts={[['Poder', move.name === 'Max Guard' ? 'Status' : BY_BASE_POWER]]}
              />
            ))}
          </Group>
        )}
        {first.length > 0 && (
          <Group title="Golpes G-Max" mechanic="dynamax" note="Exclusivos das formas Gigantamax: substituem o golpe Max do mesmo tipo.">
            {first.map((move) => (
              <SpecialMoveCard
                key={move.name}
                name={move.name}
                type={move.type}
                badge="Exclusivo"
                effect={move.effect}
                facts={[['Poder', move.power ? `${move.power}, fixo` : BY_BASE_POWER]]}
                users={usersOf(move.users, entryByName)}
                onSelectPokemon={onSelectPokemon}
              />
            ))}
          </Group>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {first.length > 0 && (
        <Group title="Golpes Z exclusivos" mechanic="z" note="Só para certos Pokémon, com o cristal Z próprio e o golpe base certo.">
          {first.map((move) => (
            <SpecialMoveCard
              key={move.name}
              name={move.name}
              type={move.type}
              badge="Exclusivo"
              effect={move.effect}
              facts={[
                ['Categoria', move.category && <CategoryLabel category={move.category} />],
                ['Poder', move.power ?? '—'],
                ['Golpe base', move.baseMove],
                ['Cristal Z', move.crystal],
              ]}
              users={usersOf(move.shown, entryByName)}
              onSelectPokemon={onSelectPokemon}
            />
          ))}
        </Group>
      )}
      {second.length > 0 && (
        <Group title="Golpes Z por tipo" mechanic="z" note="Qualquer Pokémon com o cristal do tipo: o golpe de dano daquele tipo vira o golpe Z.">
          {second.map((move) => (
            <SpecialMoveCard
              key={move.name}
              name={move.name}
              type={move.type}
              facts={[['Cristal Z', move.crystal], ['Poder', BY_BASE_POWER]]}
            />
          ))}
        </Group>
      )}
    </div>
  );
}

export default memo(SpecialMoves);

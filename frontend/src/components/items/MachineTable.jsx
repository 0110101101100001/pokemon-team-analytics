import { memo } from 'react';
import PokemonTypeBadge from '../PokemonTypeBadge';
import { LearnersRow, LearnersToggle } from '../moves/LearnersToggle';
import { fetchMachineLearners, hasMachineLearners } from '../../services/machineLearners';
import { CELL, HEAD, MOVE_NAME_BUTTON, ROW } from '../moves/moveTableStyles';
import CategoryLabel from '../moves/CategoryLabel';
import EmptyState from '../EmptyState';
import { moveName } from '../../utils/moveNames';

const learnersPanelId = (code) => `aprendem-${code}`;
const machineLearnersQuery = (gameId, move) => ({
  queryKey: ['machine-learners', gameId, move],
  queryFn: () => fetchMachineLearners(gameId, move),
});

const MachineRow = memo(function MachineRow({
  machine, gameId, withLearners, columns, open, onToggle, onSelectMove, context, entryByName, onSelectPokemon,
}) {
  const { code, move, type, damageClass, power, accuracy } = machine;
  const panelId = learnersPanelId(code);
  return (
    <>
      <tr className={`${ROW} ${open ? 'bg-accent/10' : ''}`}>
        <td className={`${CELL} whitespace-nowrap font-reading tabular-nums text-xs font-bold tracking-wider text-ink-soft`}>{code.toUpperCase()}</td>
        <td className={CELL}>
          <button type="button" onClick={() => onSelectMove(move)} className={MOVE_NAME_BUTTON}>
            {moveName(move)}
          </button>
        </td>
        <td className={CELL}>{type && <PokemonTypeBadge type={type} />}</td>
        <td className={`${CELL} text-muted max-sm:hidden`}>{damageClass ? <CategoryLabel category={damageClass} /> : '—'}</td>
        <td className={`${CELL} text-right font-reading tabular-nums`}>{power ?? '—'}</td>
        <td className={`${CELL} text-right font-reading tabular-nums max-sm:hidden`}>{accuracy ? `${accuracy}%` : '—'}</td>
        {withLearners && (
          <td className={`${CELL} text-right`}>
            <LearnersToggle move={move} open={open} panelId={panelId} onToggle={() => onToggle(code)} />
          </td>
        )}
      </tr>
      {open && withLearners && (
        <LearnersRow
          columns={columns}
          id={panelId}
          move={move}
          query={machineLearnersQuery(gameId, move)}
          context={`por ${code.slice(0, 2).toUpperCase()} em ${context}`}
          entryByName={entryByName}
          onSelectPokemon={onSelectPokemon}
        />
      )}
    </>
  );
});

/**
 * Lista de TMs, HMs e TRs de um jogo. `machines`: [{ code, move, type, damageClass, power, accuracy }].
 * O botão "Pokémon" abre quem aprende o golpe por máquina naquele jogo; some nos jogos sem esses dados na PokéAPI.
 */
function MachineTable({ machines, gameId, gameLabel, openCode, onToggle, onSelectMove, entryByName, onSelectPokemon, onClearFilters }) {
  const withLearners = hasMachineLearners(gameId);
  const columns = withLearners ? 7 : 6;

  if (machines.length === 0) {
    return <EmptyState copy="machines" action={onClearFilters && { onClick: onClearFilters }} />;
  }

  return (
    <div className="paper-card table-scroll max-lg:overflow-x-auto">
      <table className="w-full border-collapse font-reading text-sm text-ink">
        <thead>
          <tr className="border-b border-muted/20 text-left">
            <th scope="col" className={HEAD}>Nº</th>
            <th scope="col" className={HEAD}>Golpe</th>
            <th scope="col" className={HEAD}>Tipo</th>
            <th scope="col" className={`${HEAD} max-sm:hidden`}>Categoria</th>
            <th scope="col" className={`${HEAD} text-right`}>Poder</th>
            <th scope="col" className={`${HEAD} text-right max-sm:hidden`}>Precisão</th>
            {withLearners && <th scope="col" className={`${HEAD} text-right`}>Pokémon</th>}
          </tr>
        </thead>
        <tbody>
          {machines.map((machine) => (
            <MachineRow
              key={machine.code}
              machine={machine}
              columns={columns}
              open={machine.code === openCode}
              onToggle={onToggle}
              onSelectMove={onSelectMove}
              gameId={gameId}
              withLearners={withLearners}
              context={gameLabel}
              entryByName={entryByName}
              onSelectPokemon={onSelectPokemon}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default memo(MachineTable);

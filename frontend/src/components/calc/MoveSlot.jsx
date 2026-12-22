import { memo, useCallback } from 'react';
import PokemonTypeBadge from '../PokemonTypeBadge';
import CategoryLabel from '../moves/CategoryLabel';
import SuggestField from '../SuggestField';
import { fetchMoveSummary } from '../../services/api';
import { defaultHits } from './calcState';
import { GMAX_OUTCOMES } from '../../data/gmaxMoves';
import { effectiveMode } from '../../utils/dynamax';
import { POWERED_MODES, canPowerUp, poweredMove } from '../../utils/poweredMoves';
import { useTypeNames } from '../../i18n/typeLanguage';


const modeTitle = (mode, label, gmaxMove, typeLabel) => {
  if (!mode) return 'Usar o golpe normal';
  if (mode === 'gmax') return `Golpes do tipo ${typeLabel(gmaxMove.type)} viram ${gmaxMove.name}; os outros viram o Max do tipo`;
  return `Usar como golpe ${label}`;
};

const hitRange = ({ minHits, maxHits }) => Array.from({ length: maxHits - minHits + 1 }, (_, i) => minHits + i);

/**
 * Um dos quatro golpes de um lado: escolha do golpe, tipo, categoria e poder, crítico e,
 * nos golpes de vários acertos com número variável, quantos acertos entram na conta.
 * `battleType`: o tipo do golpe nesta batalha, já com habilidade, item, forma, clima e modo Z ou Max.
 * `gmaxMove`: o G-Max do Pokémon, que acrescenta o modo G-Max; sem ele, um G-Max já escolhido vale como Max.
 */
function MoveSlot({ index, slot, learnset, gmaxMove, battleType, dynamax, dynamaxSpent, onChange }) {
  const { typeLabel } = useTypeNames();
  const { move } = slot;
  const chosenMode = effectiveMode(slot.mode, { dynamax, dynamaxSpent });
  const mode = chosenMode === 'gmax' && !gmaxMove ? 'max' : chosenMode;
  // Em Dynamax só existem Max e G-Max; sem ele, nenhum dos dois (só Normal e Z).
  const modes = [['', 'Normal'], ...Object.entries(POWERED_MODES), ...(gmaxMove ? [['gmax', 'G-Max']] : [])].filter(([option]) => {
    const isMax = option === 'max' || option === 'gmax';
    return dynamax ? isMax : !isMax;
  });
  const isStatus = move?.damageClass === 'status';
  const variableHits = move?.maxHits > move?.minHits && !mode;
  const powered = mode && canPowerUp(move) ? poweredMove(move, mode, gmaxMove, battleType || move.type) : null;

  const outcomes = powered?.powered === 'gmax' ? GMAX_OUTCOMES[powered.slug] : null;
  const patch = useCallback((changes) => onChange(index, changes), [index, onChange]);
  const pickMove = useCallback((slug) => {
    if (!slug) {
      onChange(index, { move: null, hits: 1, crit: false, mode: '' });
      return;
    }
    fetchMoveSummary(slug).then((summary) => summary && onChange(index, { move: summary, hits: defaultHits(summary) }));
  }, [index, onChange]);

  const controls = canPowerUp(move) || outcomes || variableHits;

  return (
    <li className="py-2.5 first:pt-0 last:pb-0">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <SuggestField
            label={`Golpe ${index + 1}`}
            placeholder={`Golpe ${index + 1}`}
            value={move?.slug ?? null}
            options={learnset}
            onPick={pickMove}
          />
        </div>
        <label className="flex shrink-0 cursor-pointer items-center gap-1 font-hand text-base leading-none text-muted" title="Golpe crítico">
          <input
            type="checkbox"
            checked={slot.crit}
            disabled={!move || isStatus}
            onChange={(e) => patch({ crit: e.target.checked })}
            className="h-4 w-4 cursor-pointer accent-accent disabled:cursor-not-allowed"
          />
          Crít.
        </label>
      </div>

      {move && (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-muted">
          <PokemonTypeBadge type={battleType || move.type} className="!px-1.5 !text-xs" />
          <CategoryLabel category={move.damageClass} />
          {isStatus ? (
            <span>{dynamax ? '· vira Max Guard' : '· não causa dano'}</span>
          ) : powered ? (
            <span className="font-reading tabular-nums">
              · {powered.name}, poder {move.power ?? 'variável'} → <strong className="text-ink">{powered.power}</strong>
            </span>
          ) : (
            <span className="font-reading tabular-nums">· poder {move.power ?? 'variável'}</span>
          )}
          {move.maxHits > 1 && !variableHits && !powered && <span>· {move.maxHits} acertos</span>}
          {/* O que se ajusta no golpe fica junto, na ponta direita da linha: modo, sorteio do G-Max e acertos. */}
          {controls && (
            <span className="ml-auto flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
              {canPowerUp(move) && (
                // Grupo de alternância: um bloco só, com divisórias e a opção ativa tingida.
                <span role="group" aria-label={`Golpe ${index + 1} como Z, Max${gmaxMove ? ' ou G-Max' : ''}`} className="inline-flex divide-x-[1.5px] divide-line-strong overflow-hidden rounded-sm border-[1.5px] border-line-strong">
                  {modes.map(([option, label]) => (
                    <button
                      key={option || 'normal'}
                      type="button"
                      aria-pressed={mode === option}
                      onClick={() => patch({ mode: option })}
                      title={modeTitle(option, label, gmaxMove, typeLabel)}
                      className={`h-6 cursor-pointer px-1.5 font-reading text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt ${
                        mode === option ? 'bg-accent/15 font-semibold text-ink' : 'text-ink-soft hover:bg-ink/5 hover:text-ink'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </span>
              )}
              {outcomes && (
                <label className="flex items-center gap-1 font-hand text-base leading-none text-muted">
                  Sorteio
                  <select
                    value={outcomes.some(([value]) => value === slot.outcome) ? slot.outcome : outcomes[0][0]}
                    onChange={(e) => patch({ outcome: e.target.value })}
                    aria-label={`Sorteio do golpe ${index + 1}`}
                    className="h-7 max-w-full cursor-pointer rounded-sm border-[1.5px] border-ink bg-surface px-1 font-reading text-xs text-ink"
                  >
                    {outcomes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
              )}
              {variableHits && (
                <label className="flex items-center gap-1 font-hand text-base leading-none text-muted">
                  Acertos
                  <select
                    value={slot.hits}
                    onChange={(e) => patch({ hits: Number(e.target.value) })}
                    aria-label={`Acertos do golpe ${index + 1}`}
                    className="h-7 cursor-pointer rounded-sm border-[1.5px] border-ink bg-surface px-1 font-reading text-xs tabular-nums text-ink"
                  >
                    {hitRange(move).map((hits) => <option key={hits} value={hits}>{hits}×</option>)}
                  </select>
                </label>
              )}
            </span>
          )}
          {powered?.effect && <span className="basis-full">{powered.effect}</span>}
        </div>
      )}
    </li>
  );
}

export default memo(MoveSlot);

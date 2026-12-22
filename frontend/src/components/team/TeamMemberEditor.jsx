import { memo, useCallback, useState } from 'react';
import { Eraser, Loader2, TriangleAlert } from 'lucide-react';
import PokemonTypeBadge from '../PokemonTypeBadge';
import CategoryLabel from '../moves/CategoryLabel';
import SuggestField from '../SuggestField';
import StatSpreadEditor from '../battle/StatSpreadEditor';
import StatPointsEditor from '../champions/StatPointsEditor';
import { CHAMPIONS_LEVEL, toChampionsSet } from '../../utils/teamRules';
import { fetchItemNames, fetchMoveSummary, gridSpriteUrl, officialSpriteUrl } from '../../services/api';
import { formatSlug } from '../../utils/filters';
import { TERA_TYPES, clampLevel, createBattleSet } from '../../utils/stats';
import { usePokemonBattleData } from '../../hooks/usePokemonBattleData';
import SaveBuildButton from '../builds/SaveBuildButton';
import { buildFromSet, speciesName } from '../../utils/builds';
import { useTypeNames } from '../../i18n/typeLanguage';
import TeraIcon from '../types/TeraIcon';

const MOVE_SLOTS = [0, 1, 2, 3];

/** A arte oficial em 72 px: a miniatura do próprio site (a da grade) e, se faltar, a original da PokéAPI. */
function MemberArtwork({ id }) {
  const [failed, setFailed] = useState(false);
  return (
    <img
      src={failed ? officialSpriteUrl(id) : gridSpriteUrl(id, 'official')}
      alt=""
      width={72}
      height={72}
      decoding="async"
      onError={failed ? undefined : () => setFailed(true)}
      className="h-[72px] w-[72px] shrink-0 object-contain"
    />
  );
}

function MoveField({ index, move, learnset, onPick }) {
  const handlePick = useCallback((slug) => onPick(index, slug), [index, onPick]);

  return (
    <li>
      <SuggestField
        label={`Golpe ${index + 1}`}
        placeholder={`Golpe ${index + 1}`}
        value={move?.slug ?? null}
        options={learnset}
        onPick={handlePick}
      />
      <p className="relative mt-1 flex h-5 items-center gap-1.5 text-xs font-medium text-muted">
        {move && (
          <>
            <PokemonTypeBadge type={move.type} className="!px-1.5 !text-xs" />
            <CategoryLabel category={move.damageClass} iconOnly />
            {move.power && <span title="Poder" className="tabular-nums"><span className="sr-only">Poder </span>{move.power}</span>}
          </>
        )}
      </p>
    </li>
  );
}

/** Editor do set de um membro do time: item, habilidade, Tera, nível, natureza, EVs/IVs e os quatro golpes. */
// `champions`: time do Champions, com nível 50 fixo, pontos de atributo no lugar de EVs e IVs, e sem Tera.
function TeamMemberEditor({ member, onChange, champions = false }) {
  const { typeLabel } = useTypeNames();
  const { id, name, types, set } = member;
  const battle = usePokemonBattleData(name);

  const patch = useCallback((changes) => onChange(id, changes), [id, onChange]);
  const pickItem = useCallback((slug) => patch({ item: slug ?? '' }), [patch]);
  // Uma habilidade que a espécie não tem (set vindo de outra forma) aparece mesmo assim, para não sumir em silêncio.
  const abilities = set.ability && !battle.abilities.includes(set.ability) ? [set.ability, ...battle.abilities] : battle.abilities;

  const pickMove = useCallback((index, slug) => {
    const place = (move) => onChange(id, (current) => ({ moves: current.moves.map((kept, i) => (i === index ? move : kept)) }));
    if (!slug) {
      place(null);
      return;
    }
    fetchMoveSummary(slug).then((summary) => summary && place(summary));
  }, [id, onChange]);

  // Volta ao set vazio (sem item, golpes, EVs; natureza neutra), mantendo o nível.
  const clearSet = useCallback(
    () => patch(champions ? toChampionsSet(createBattleSet()) : { ...createBattleSet(), level: set.level }),
    [patch, set.level, champions],
  );

  // Sem habilidade escolhida vale a primeira da espécie, a mesma que o campo mostra.
  const getBuild = useCallback(
    () => buildFromSet(speciesName(name), set, { ability: set.ability || battle.abilities[0] || '' }),
    [name, set, battle.abilities],
  );

  return (
    <section className="paper-card p-4 pt-5 sm:p-5 sm:pt-6" aria-label={`Set de ${formatSlug(name)}`}>
      <header className="flex items-center gap-3 border-b border-ink-soft/25 pb-3">
        <MemberArtwork id={id} />
        <div className="min-w-0 flex-1">
          <p className="font-hand text-lg leading-none text-muted">Ficha de batalha</p>
          <h3 className="truncate font-serif text-xl font-black tracking-tight text-ink">{formatSlug(name)}</h3>
          <div className="mt-1 flex gap-1">{types.map((type) => <PokemonTypeBadge key={type} type={type} />)}</div>
        </div>
        {champions ? (
          <p className="w-16 shrink-0 text-center">
            <span className="paper-label">Nível</span>
            <span className="block font-reading text-base tabular-nums text-ink">{CHAMPIONS_LEVEL}</span>
          </p>
        ) : (
        <label className="w-16 shrink-0">
          <span className="paper-label">Nível</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={100}
            value={set.level}
            onChange={(e) => patch({ level: clampLevel(e.target.value) })}
            className="paper-field px-1.5 text-center tabular-nums"
          />
        </label>
        )}
      </header>

      {battle.status === 'error' && (
        <p role="alert" className="mt-3 flex items-center gap-2 text-xs font-medium text-danger">
          <TriangleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Não foi possível carregar os atributos e golpes deste Pokémon.
        </p>
      )}

      <div className="mt-4 grid gap-5 md:grid-cols-2">
        <div className="space-y-4">
          <div>
            <span className="paper-label">Item</span>
            <SuggestField
              label="Item segurado"
              placeholder="Item (ex.: Leftovers)"
              value={set.item || null}
              loadOptions={fetchItemNames}
              onPick={pickItem}
            />
          </div>

          <div className={champions ? "" : "grid grid-cols-2 gap-3"}>
            <label className="block">
              <span className="paper-label">Habilidade</span>
              {/* Sem habilidade no set vale a primeira da espécie, e é ela que o campo mostra. */}
              <select
                value={set.ability || abilities[0] || ''}
                onChange={(e) => patch({ ability: e.target.value })}
                disabled={!abilities.length}
                className="paper-field cursor-pointer"
              >
                {!abilities.length && <option value="">Carregando...</option>}
                {abilities.map((ability) => (
                  <option key={ability} value={ability}>
                    {formatSlug(ability)}{ability === battle.hiddenAbility ? ' (oculta)' : ''}
                  </option>
                ))}
              </select>
            </label>
            {!champions && (
            <label>
              <span className="paper-label">Tera</span>
              <span className="flex items-center gap-1.5">
                <TeraIcon type={set.teraType} className="h-8 w-8" />
                <select
                  value={set.teraType ?? ''}
                  data-type={set.teraType || undefined}
                  onChange={(e) => patch({ teraType: e.target.value || null })}
                  className="paper-field min-w-0 flex-1 cursor-pointer"
                >
                  <option value="" className="bg-surface text-ink">Sem Tera</option>
                  {TERA_TYPES.map((type) => <option key={type} value={type} data-type={type}>{typeLabel(type)}</option>)}
                </select>
              </span>
            </label>
            )}
          </div>

          <div>
            <span className="paper-label flex items-center gap-1.5">
              Golpes
              {battle.status === 'loading' && <Loader2 className="h-3 w-3 animate-spin" aria-label="carregando golpes" />}
            </span>
            {/* Os quatro golpes em 2×2, como no jogo. */}
            <ul className="grid grid-cols-1 gap-x-3 gap-y-1 sm:grid-cols-2">
              {MOVE_SLOTS.map((index) => (
                <MoveField key={index} index={index} move={set.moves[index]} learnset={battle.learnset} onPick={pickMove} />
              ))}
            </ul>
          </div>
        </div>

        {champions
          ? <StatPointsEditor baseStats={battle.baseStats} set={set} onChange={patch} />
          : <StatSpreadEditor baseStats={battle.baseStats} set={set} onChange={patch} />}
      </div>
      <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-ink-soft/25 pt-3">
        <button type="button" onClick={clearSet} className="btn-outline cursor-pointer font-serif">
          <Eraser className="h-4 w-4" aria-hidden="true" />
          Limpar set
        </button>
        {/* As builds salvas são da Smogon (EVs); um set do Champions não vira build. */}
        {!champions && <SaveBuildButton getBuild={getBuild} />}
      </div>
    </section>
  );
}

export default memo(TeamMemberEditor);

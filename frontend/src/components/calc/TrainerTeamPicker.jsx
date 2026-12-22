import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, TriangleAlert } from 'lucide-react';
import BrushLoader from '../BrushLoader';
import { MemberShortcut, SelectField, SourcePanel } from './SourcePanel';
import { queryClient } from '../../services/queryClient';
import { fetchTrainersWithTeams } from '../../services/trainers';
import { battleDataQuery, moveSummaryOf } from '../../utils/battleData';
import { formatSlug } from '../../utils/filters';
import { battleGroupsOf, battleKey, createNameMatcher, gameLabelsOf, hasTeamVariants, resolveTrainerPokemon, stageName, trainerMemberSet } from '../../utils/trainers';

const RESULT_LIMIT = 6;
const NO_TRAINERS = [];
const trainersWithTeamsQuery = { queryKey: ['trainers-with-teams'], queryFn: () => fetchTrainersWithTeams(), retry: false };

/** Busca de treinador pelo nome, com os resultados logo abaixo do campo. Enter escolhe o primeiro. */
function TrainerSearch({ trainers, onPick }) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const searching = deferredQuery.trim().length > 0;

  const results = useMemo(() => {
    if (!searching) return [];
    const matches = createNameMatcher(deferredQuery);
    return trainers.filter(matches).slice(0, RESULT_LIMIT);
  }, [deferredQuery, searching, trainers]);

  const pick = (trainer) => {
    onPick(trainer.slug);
    setQuery('');
  };

  return (
    <div>
      <label className="block">
        <span className="mb-0.5 block font-hand text-base leading-none text-umber">Treinador</span>
        <span className="relative block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-umber/70" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results[0]) {
                e.preventDefault();
                pick(results[0]);
              }
            }}
            placeholder="Nome do treinador..."
            className="paper-field h-9 w-full pl-8 font-reading text-[13px]"
          />
        </span>
      </label>

      {searching && (
        results.length ? (
          <ul className="mt-1.5 space-y-1">
            {results.map((trainer) => (
              <li key={trainer.slug}>
                <button
                  type="button"
                  onClick={() => pick(trainer)}
                  className="block w-full cursor-pointer truncate rounded-md border border-umber/15 bg-paper/70 px-2.5 py-1.5 text-left transition-colors hover:border-smeargle-olive hover:bg-smeargle-olive/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
                >
                  <span className="font-reading text-sm font-semibold text-smeargle-text">{trainer.name}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-2 text-center font-reading text-sm text-smeargle-textDim">Nenhum treinador encontrado.</p>
        )
      )}
    </div>
  );
}

/** Jogo, batalha e variante escolhidos; o que estiver vazio ou não existir mais cai na primeira opção. */
function resolveSelection(trainer, { game, groupKey, battleId }) {
  if (!trainer) return { games: [], groups: [] };
  const games = gameLabelsOf(trainer.battles);
  const chosenGame = games.includes(game) ? game : games[0];
  const groups = battleGroupsOf(trainer, chosenGame);
  const group = groups.find((candidate) => candidate.key === groupKey) ?? groups[0];
  const battle = group?.variants.find((candidate) => candidate.id === battleId) ?? group?.variants[0];
  return { games, game: chosenGame, groups, group, battle };
}

/** Seleção que abre direto em uma batalha (o link "Abrir na Calculadora" do card da Liga), ou null. */
function selectionForBattle(trainers, battleId) {
  for (const trainer of trainers) {
    const battle = trainer.battles.find((candidate) => candidate.id === battleId);
    if (battle) return { slug: trainer.slug, game: battle.games, groupKey: battleKey(battle), battleId };
  }
  return null;
}

/**
 * Puxa o time de um líder, Elite 4 ou campeão para o lado do oponente: escolhe o treinador, a batalha e,
 * quando houver, a variante do time; cada Pokémon vira um atalho com o nível e os golpes do jogo.
 * Os dados só são buscados ao abrir.
 */
function TrainerTeamPicker({ pool, activeMember, initialBattleId = null, onPick }) {
  // Com uma batalha pedida no endereço, o seletor já nasce aberto.
  const [opened, setOpened] = useState(Boolean(initialBattleId));
  const league = useQuery({ ...trainersWithTeamsQuery, enabled: opened }, queryClient);
  const battleData = useQuery({ ...battleDataQuery, enabled: opened }, queryClient);
  const queries = [league, battleData];
  const ready = queries.every((query) => query.isSuccess);
  const failed = queries.some((query) => query.isError);
  const retry = () => queries.filter((query) => query.isError).forEach((query) => query.refetch());
  const trainers = league.data ?? NO_TRAINERS;
  const [selection, setSelection] = useState({ slug: '', game: '', groupKey: '', battleId: '' });

  const entryByName = useMemo(() => new Map(pool.map((entry) => [entry.name, entry])), [pool]);

  const moveData = battleData.data;
  const membersOf = useCallback((chosen) => {
    if (!chosen || !moveData) return [];
    const summaryOf = (slug) => moveSummaryOf(moveData, slug);
    return chosen.team
      .map((member) => ({ member, entry: resolveTrainerPokemon(entryByName, member.slug) }))
      .filter(({ entry }) => entry)
      .map(({ member, entry }) => ({ member, entry, set: trainerMemberSet(member, summaryOf) }));
  }, [entryByName, moveData]);
  // O time inteiro vai junto, para os outros virarem reservas.
  const teamPick = (chosen, team, index) => ({
    key: `trainer:${chosen.id}`,
    index,
    members: team.map(({ entry, set }) => ({ pokemon: entry, set })),
  });

  // Ao trocar de treinador, jogo, batalha ou variante, o primeiro Pokémon do time já entra em campo.
  // Trocar de jogo volta para a primeira batalha dele; trocar de batalha, para a primeira variante.
  const apply = (next) => {
    setSelection(next);
    const { battle } = resolveSelection(trainers.find((candidate) => candidate.slug === next.slug), next);
    const team = membersOf(battle);
    if (team.length) onPick(team[0].entry, team[0].set, teamPick(battle, team, 0));
  };
  const choose = (slug, game = '', groupKey = '', battleId = '') => apply({ slug, game, groupKey, battleId });

  // O time da batalha pedida no endereço entra em campo quando os dados chegam, uma vez só.
  const presetBattle = useRef(initialBattleId);
  useEffect(() => {
    if (!ready || !presetBattle.current) return;
    const preset = selectionForBattle(trainers, presetBattle.current);
    presetBattle.current = null;
    if (preset) apply(preset);
  });

  const trainer = trainers.find((candidate) => candidate.slug === selection.slug);
  const { games, game, groups, group, battle } = useMemo(() => resolveSelection(trainer, selection), [trainer, selection]);

  const members = useMemo(() => membersOf(battle), [battle, membersOf]);

  return (
    <SourcePanel title="Time de um treinador" selected={trainer && battle ? [trainer.name, stageName(battle)?.toLowerCase()].filter(Boolean).join(' · ') : trainer?.name} defaultOpen={Boolean(initialBattleId)} onOpen={() => (opened ? retry() : setOpened(true))}>
      {!ready && !failed && (
        <BrushLoader label="Carregando os treinadores..." className="items-start py-2" />
      )}

      {failed && (
        <p role="alert" className="flex items-center gap-2 py-1 text-xs font-medium text-vermilion-deep">
          <TriangleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Não foi possível carregar os treinadores.
          <button type="button" onClick={retry} className="cursor-pointer underline underline-offset-2">Tentar de novo</button>
        </p>
      )}

      {ready && (
        <>
          <TrainerSearch trainers={trainers} onPick={choose} />
          {group && (
            <div className="flex flex-wrap items-end gap-2">
              {games.length > 1 && (
                <div className="min-w-0 grow basis-40">
                  <SelectField label="Jogo" value={game} onChange={(nextGame) => choose(trainer.slug, nextGame)}>
                    {games.map((label) => <option key={label} value={label}>{label}</option>)}
                  </SelectField>
                </div>
              )}
              {/* Aparece mesmo com uma batalha só: é onde se lê se ela é revanche. */}
              <div className="min-w-0 grow-[2] basis-48">
                <SelectField label="Batalha" value={group.key} onChange={(groupKey) => choose(trainer.slug, game, groupKey)}>
                  {groups.map((candidate) => (
                    <option key={candidate.key} value={candidate.key}>{candidate.label}</option>
                  ))}
                </SelectField>
              </div>
              {hasTeamVariants(group) && (
                <div className="min-w-0 grow basis-32">
                  <SelectField label="Variante" value={battle.id} onChange={(battleId) => choose(trainer.slug, game, group.key, battleId)}>
                    {group.variants.map((candidate) => (
                      <option key={candidate.id} value={candidate.id}>{candidate.teamVariant}</option>
                    ))}
                  </SelectField>
                </div>
              )}
            </div>
          )}

          {members.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label={`Time de ${trainer.name}`}>
              {members.map(({ member, entry, set }, index) => (
                // O mesmo Pokémon pode aparecer duas vezes em um time (os dois Onix de Bruno), daí o índice na chave.
                <li key={`${member.slug}-${index}`}>
                  <MemberShortcut
                    spriteId={entry.id}
                    label={`Usar ${formatSlug(entry.name)} (nível ${member.level}) de ${trainer.name}`}
                    caption={`Nv. ${member.level}`}
                    active={activeMember === `trainer:${battle.id}|${index}`}
                    onClick={() => onPick(entry, set, teamPick(battle, members, index))}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </SourcePanel>
  );
}

export default memo(TrainerTeamPicker);

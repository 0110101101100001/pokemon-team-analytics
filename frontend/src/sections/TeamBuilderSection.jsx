import { useCallback, useMemo, useRef, useState } from 'react';
import { BookOpen, FileInput, Save } from 'lucide-react';
import PokemonPicker from '../components/battle/PokemonPicker';
import CandidateCompare from '../components/team/CandidateCompare';
import CollectionPicks from '../components/team/CollectionPicks';
import CopyShowdownButton from '../components/team/CopyShowdownButton';
import ImportTeamForm from '../components/team/ImportTeamForm';
import ShareTeamButton from '../components/team/ShareTeamButton';
import SectionHeading from '../components/layout/SectionHeading';
import MoveCoverage from '../components/team/MoveCoverage';
import SketchPanel from '../components/team/SketchPanel';
import TeamMemberEditor from '../components/team/TeamMemberEditor';
import TeamSlots from '../components/team/TeamSlots';
import TeamSuggestions from '../components/team/TeamSuggestions';
import TeamManagerModal from '../components/TeamManagerModal';
import TeamTypeTable from '../components/TeamTypeTable';
import { normalizeBattleSet } from '../utils/stats';
import { entryForBuild, setFromBuild } from '../utils/builds';
import { fetchMoveSummary } from '../services/api';
import { useAppActions } from '../components/builds/appActions';
import { applyDefaultSpread, applySmogonChoices, newMemberSet } from '../utils/defaultSpread';
import { fromStoredTeam } from '../utils/savedTeams';
import { TEAM_SIZE, speciesOf, teamSlotFor } from '../utils/teamScore';
import { SHARE_PARAM, decodeTeam, membersFromBuilds } from '../utils/teamShare';
import { useConsumeHashParam } from '../hooks/useHashParam';
import { ALONE_MESSAGE, BENCH_MESSAGE, isBirthdayTheme, useBirthdayTheme } from '../theme/birthday';

const OUTLINE_BUTTON = 'btn-outline cursor-pointer font-serif disabled:cursor-not-allowed disabled:opacity-50';

// Abas na ordem de uso: primeiro analisar o time como está (as fraquezas antes da cobertura dos golpes), depois decidir
// quem entra (o próximo Pokémon, a dúvida entre candidatos e, por fim, o time inteiro de uma vez).
const PANELS = [
  { key: 'defense', label: 'Fraquezas' },
  { key: 'coverage', label: 'Cobertura' },
  { key: 'suggestions', label: 'Sugestões' },
  { key: 'compare', label: 'Comparar' },
  { key: 'sketch', label: 'Esboço' },
];

export default function TeamBuilderSection({ team, onTeamChange, pool, session, collections, entryByName }) {
  const [selectedId, setSelectedId] = useState(null);
  const [panel, setPanel] = useState('defense');
  const [managerOpen, setManagerOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  // Time de um link compartilhado esperando confirmação, quando já havia um time em montagem.
  const [sharedBuilds, setSharedBuilds] = useState(null);
  const { notify } = useAppActions();

  const isFull = team.length >= TEAM_SIZE;
  const selected = team.find((member) => member.id === selectedId) ?? team[0] ?? null;
  const takenSpecies = useMemo(() => new Set(team.map(speciesOf)), [team]);

  // Escolhido à mão: entra no nível da preferência da conta e recebe os EVs e a natureza dela.
  const addPokemon = useCallback((pokemon) => {
    const joins = teamSlotFor(team, pokemon) === 'ok';
    onTeamChange((current) => (teamSlotFor(current, pokemon) === 'ok' ? [...current, { ...pokemon, set: newMemberSet() }] : current));
    if (joins) {
      applyDefaultSpread(onTeamChange, pokemon);
      applySmogonChoices(onTeamChange, pokemon);
    }
    setSelectedId(pokemon.id);
  }, [team, onTeamChange]);

  // Build salva: entra com o set dela (item, habilidade, natureza, EVs, IVs, Tera e golpes), sem a distribuição padrão.
  // Os golpes vêm da PokéAPI, como na Calculadora.
  const addBuild = useCallback(async (build) => {
    const { speciesSlug, moveSlugs, set } = setFromBuild(build);
    const entry = entryForBuild(pool, speciesSlug);
    if (!entry) {
      notify(`Não encontrei ${build.species} na Pokédex.`, { tone: 'info' });
      return;
    }
    if (teamSlotFor(team, entry) !== 'ok') {
      notify(team.length >= TEAM_SIZE ? 'O time já tem seis Pokémon.' : `${build.species} já está no time.`, { tone: 'info' });
      return;
    }
    const moves = await Promise.all(moveSlugs.map((slug) => fetchMoveSummary(slug).catch(() => null)));
    const member = { ...entry, set: normalizeBattleSet({ ...set, moves }) };
    onTeamChange((current) => (teamSlotFor(current, member) === 'ok' ? [...current, member] : current));
    setSelectedId(member.id);
    const missing = moveSlugs.length - moves.filter(Boolean).length;
    if (missing) notify(missing === 1 ? 'Build adicionada; 1 golpe não foi reconhecido.' : `Build adicionada; ${missing} golpes não foram reconhecidos.`, { tone: 'info' });
  }, [pool, team, onTeamChange, notify]);

  // Candidato escolhido na comparação: entra na vaga nova ou no lugar de quem sai, com o set que foi testado.
  const placeCandidate = useCallback((pokemon, replaceIndex) => {
    const member = { ...pokemon, set: pokemon.set ? normalizeBattleSet(pokemon.set) : newMemberSet() };
    onTeamChange((current) => {
      if (replaceIndex == null) return teamSlotFor(current, member) === 'ok' ? [...current, member] : current;
      return current.map((existing, index) => (index === replaceIndex ? member : existing));
    });
    // Sem set testado na comparação, vale a preferência, como em quem é escolhido à mão.
    if (!pokemon.set) applyDefaultSpread(onTeamChange, member);
    setSelectedId(member.id);
  }, [onTeamChange]);

  const removePokemon = useCallback((id) => {
    onTeamChange((current) => current.filter((member) => member.id !== id));
  }, [onTeamChange]);

  // `changes` é um objeto parcial do set ou uma função (set atual) → objeto parcial.
  const updateSet = useCallback((id, changes) => {
    onTeamChange((current) => current.map((member) => {
      if (member.id !== id) return member;
      const resolved = typeof changes === 'function' ? changes(member.set) : changes;
      return { ...member, set: { ...member.set, ...resolved } };
    }));
  }, [onTeamChange]);

  const loadTeam = useCallback((stored) => {
    onTeamChange(fromStoredTeam(stored, pool));
    setSelectedId(null);
  }, [pool, onTeamChange]);

  // Com o esboço aplicado o time fica completo: a análise volta para a primeira aba, as fraquezas.
  const loadSketch = useCallback((members) => {
    loadTeam(members);
    setPanel('defense');
  }, [loadTeam]);

  // Builds (do texto do Showdown ou de um link) no lugar do time em montagem.
  const replaceWithBuilds = useCallback(async (builds) => {
    const { members, skipped, missingMoves } = await membersFromBuilds(builds, pool, fetchMoveSummary);
    if (!members.length) {
      notify('Nenhum Pokémon do time foi reconhecido.', { tone: 'info' });
      return false;
    }
    onTeamChange(members);
    setSelectedId(null);
    setPanel('defense');
    const notes = [
      skipped.length && `${skipped.join(', ')} ficou de fora (desconhecido ou repetido).`,
      missingMoves && (missingMoves === 1 ? '1 golpe não foi reconhecido.' : `${missingMoves} golpes não foram reconhecidos.`),
    ].filter(Boolean);
    notify(notes.length ? `Time carregado. ${notes.join(' ')}` : `Time carregado com ${members.length} Pokémon.`, { tone: notes.length ? 'info' : 'success' });
    return true;
  }, [pool, onTeamChange, notify]);

  const importBuilds = useCallback(async (builds) => {
    if (await replaceWithBuilds(builds)) setImporting(false);
  }, [replaceWithBuilds]);

  const latestTeam = useRef(team);
  latestTeam.current = team;
  useConsumeHashParam(SHARE_PARAM, async (code) => {
    const builds = await decodeTeam(code);
    if (!builds) {
      notify('O link do time está incompleto ou quebrado.', { tone: 'info' });
      return;
    }
    if (latestTeam.current.length === 0) replaceWithBuilds(builds);
    else setSharedBuilds(builds);
  });
  const acceptShared = () => {
    replaceWithBuilds(sharedBuilds);
    setSharedBuilds(null);
  };

  const getTeam = useCallback(() => team, [team]);
  // O "+" de uma vaga livre leva o foco à busca de Pokémon.
  const pickerRef = useRef(null);
  const focusPicker = useCallback(() => {
    const input = pickerRef.current?.querySelector('input');
    input?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    input?.focus({ preventScroll: true });
  }, []);
  const openManager = useCallback(() => setManagerOpen(true), []);
  const closeManager = useCallback(() => setManagerOpen(false), []);
  // Time salvo em Meus times: no aniversário, o banco do Hollow Knight avisa; nos outros temas, a própria lista basta.
  const benchRest = useCallback(() => {
    if (isBirthdayTheme()) notify(BENCH_MESSAGE, { flavor: 'bench' });
  }, [notify]);
  const birthday = useBirthdayTheme();

  // Com o time completo não há o que sugerir nem esboçar; com o time vazio, o esboço começa do zero.
  // Comparar precisa de um time para comparar contra; com o time cheio, o candidato entra no lugar de alguém.
  // O motivo vai no title da aba desativada, que segue focável (aria-disabled) para o title aparecer.
  const disabledReason = (key) => {
    if ((key === 'suggestions' || key === 'sketch') && isFull) return 'O time já tem seis Pokémon.';
    if (key === 'compare' && team.length === 0) return 'Adicione um Pokémon ao time para comparar candidatos.';
    return null;
  };
  const isPanelDisabled = (key) => disabledReason(key) != null;
  const activePanel = isPanelDisabled(panel) ? 'defense' : panel;

  return (
    <div className="space-y-4 sm:space-y-6">
      <SectionHeading
        title="Montar time"
        subtitle={(
          // Fora da pincelada do título, em 14px: quantos Pokémon o time já tem.
          <span className="font-reading text-sm text-ink-soft">
            <span className="font-bold tabular-nums text-ink">{team.length}/{TEAM_SIZE}</span> Pokémon no time
          </span>
        )}
        aside={(
          <div className="flex flex-wrap gap-2">
            {/* Copiar e Salvar só aparecem com alguém no time; "Meus times" abre também com o time vazio. */}
            <button type="button" onClick={() => setImporting((open) => !open)} aria-expanded={importing} className={OUTLINE_BUTTON}>
              <FileInput className="h-4 w-4" aria-hidden="true" />
              Importar do Showdown
            </button>
            {team.length > 0 && (
              <>
                <CopyShowdownButton getTeam={getTeam} className={OUTLINE_BUTTON} />
                <ShareTeamButton team={team} className={OUTLINE_BUTTON} />
                <button type="button" onClick={openManager} className={OUTLINE_BUTTON}>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Salvar
                </button>
              </>
            )}
            <button type="button" onClick={openManager} className="btn-outline cursor-pointer font-serif">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Meus times
            </button>
          </div>
        )}
      />

      {sharedBuilds && (
        <div role="status" className="paper-card flex flex-wrap items-center gap-3 p-4 font-reading text-sm text-ink">
          <p className="mr-auto">
            O link traz um time com {sharedBuilds.length} Pokémon ({sharedBuilds.map((build) => build.species).join(', ')}). Abrir no lugar do time em montagem?
          </p>
          <button type="button" onClick={() => setSharedBuilds(null)} className="btn-outline !min-h-9 !py-1 text-sm">Manter o meu</button>
          <button type="button" onClick={acceptShared} className="btn-action !h-9 text-sm">Abrir o time do link</button>
        </div>
      )}

      {importing && <ImportTeamForm replacing={team.length > 0} onImport={importBuilds} onClose={() => setImporting(false)} />}

      <TeamSlots team={team} selectedId={selected?.id} onSelect={setSelectedId} onRemove={removePokemon} onAdd={focusPicker} />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <div ref={pickerRef}>
          <PokemonPicker
            pool={pool}
            onPick={addPokemon}
            excludedSpecies={takenSpecies}
            disabled={isFull}
            label="Adicionar Pokémon ao time"
            placeholder={isFull ? 'Time completo: remova um Pokémon para trocar' : 'Adicionar por nome ou número...'}
          />
          </div>
          <CollectionPicks
            collections={collections}
            entryByName={entryByName}
            takenSpecies={takenSpecies}
            disabled={isFull}
            onPick={addPokemon}
            userId={session?.user?.id ?? null}
            onPickBuild={addBuild}
          />
          {selected && <TeamMemberEditor key={selected.id} member={selected} onChange={updateSet} />}
        </div>

        <section className="paper-card p-4 pt-5 sm:p-5 sm:pt-6" aria-label="Análise do time">
          <div role="tablist" aria-label="Painéis de análise do time" className="isolate mb-4 flex flex-wrap gap-x-1 gap-y-2">
            {PANELS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={activePanel === key}
                aria-disabled={isPanelDisabled(key) || undefined}
                title={disabledReason(key) ?? undefined}
                onClick={() => !isPanelDisabled(key) && setPanel(key)}
                className="ink-tab"
              >
                {label}
              </button>
            ))}
          </div>

          {team.length === 0 && activePanel !== 'sketch' ? (
            birthday ? (
              // Aniversário: o velho da caverna da Zelda. "Isto" é o Esboço, que monta um time.
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <p className="font-reading text-sm text-ink-soft">{ALONE_MESSAGE}</p>
                <button type="button" onClick={() => setPanel('sketch')} className="btn-action">Abrir o Esboço</button>
              </div>
            ) : (
              <p className="py-8 text-center font-reading text-sm text-ink-soft">
                Nenhum Pokémon no time ainda.
              </p>
            )
          ) : activePanel === 'coverage' ? (
            <MoveCoverage team={team} />
          ) : activePanel === 'defense' ? (
            <TeamTypeTable team={team} />
          ) : activePanel === 'suggestions' ? (
            <TeamSuggestions team={team} pool={pool} onAdd={addPokemon} />
          ) : activePanel === 'compare' ? (
            <CandidateCompare team={team} pool={pool} onPlace={placeCandidate} />
          ) : (
            <SketchPanel team={team} pool={pool} session={session} onLoadTeam={loadSketch} />
          )}
        </section>
      </div>

      <TeamManagerModal open={managerOpen} onClose={closeManager} session={session} team={team} onLoadTeam={loadTeam} onSaved={benchRest} />
    </div>
  );
}

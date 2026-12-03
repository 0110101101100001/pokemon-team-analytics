import { useCallback, useMemo, useState } from 'react';
import { BookOpen, Crosshair, PenLine, Scale, ShieldHalf, Sparkles } from 'lucide-react';
import PokemonPicker from '../components/battle/PokemonPicker';
import CandidateCompare from '../components/team/CandidateCompare';
import CollectionPicks from '../components/team/CollectionPicks';
import CopyShowdownButton from '../components/team/CopyShowdownButton';
import SectionHeading from '../components/layout/SectionHeading';
import MoveCoverage from '../components/team/MoveCoverage';
import SketchPanel from '../components/team/SketchPanel';
import TeamMemberEditor from '../components/team/TeamMemberEditor';
import TeamSlots from '../components/team/TeamSlots';
import TeamSuggestions from '../components/team/TeamSuggestions';
import TeamManagerModal from '../components/TeamManagerModal';
import TeamTypeTable from '../components/TeamTypeTable';
import { normalizeBattleSet } from '../utils/stats';
import { applyDefaultSpread, newMemberSet } from '../utils/defaultSpread';
import { fromStoredTeam } from '../utils/savedTeams';
import { TEAM_SIZE, speciesOf, teamSlotFor } from '../utils/teamScore';

// Abas na ordem de uso: primeiro analisar o time como está, depois decidir quem entra (o próximo Pokémon, a dúvida
// entre candidatos e, por fim, o time inteiro de uma vez).
const PANELS = [
  { key: 'coverage', label: 'Cobertura', icon: Crosshair },
  { key: 'defense', label: 'Fraquezas', icon: ShieldHalf },
  { key: 'suggestions', label: 'Sugestões', icon: Sparkles },
  { key: 'compare', label: 'Comparar', icon: Scale },
  { key: 'sketch', label: 'Esboço', icon: PenLine },
];

export default function TeamBuilderSection({ team, onTeamChange, pool, session, collections, entryByName }) {
  const [selectedId, setSelectedId] = useState(null);
  const [panel, setPanel] = useState('coverage');
  const [managerOpen, setManagerOpen] = useState(false);

  const isFull = team.length >= TEAM_SIZE;
  const selected = team.find((member) => member.id === selectedId) ?? team[0] ?? null;
  const takenSpecies = useMemo(() => new Set(team.map(speciesOf)), [team]);

  // Escolhido à mão: entra no nível da preferência da conta e recebe os EVs e a natureza dela.
  const addPokemon = useCallback((pokemon) => {
    const joins = teamSlotFor(team, pokemon) === 'ok';
    onTeamChange((current) => (teamSlotFor(current, pokemon) === 'ok' ? [...current, { ...pokemon, set: newMemberSet() }] : current));
    if (joins) applyDefaultSpread(onTeamChange, pokemon);
    setSelectedId(pokemon.id);
  }, [team, onTeamChange]);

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

  // Com o esboço aplicado o time fica completo: a análise volta para a cobertura dos golpes.
  const loadSketch = useCallback((members) => {
    loadTeam(members);
    setPanel('coverage');
  }, [loadTeam]);

  const getTeam = useCallback(() => team, [team]);
  const openManager = useCallback(() => setManagerOpen(true), []);
  const closeManager = useCallback(() => setManagerOpen(false), []);

  // Com o time completo não há o que sugerir nem esboçar; com o time vazio, o esboço começa do zero.
  // Comparar precisa de um time para comparar contra; com o time cheio, o candidato entra no lugar de alguém.
  // O motivo vai no title da aba desativada, que segue focável (aria-disabled) para o title aparecer.
  const disabledReason = (key) => {
    if ((key === 'suggestions' || key === 'sketch') && isFull) return 'O time já tem seis Pokémon.';
    if (key === 'compare' && team.length === 0) return 'Adicione um Pokémon ao time para comparar candidatos.';
    return null;
  };
  const isPanelDisabled = (key) => disabledReason(key) != null;
  const activePanel = isPanelDisabled(panel) ? 'coverage' : panel;

  return (
    <div className="space-y-4 sm:space-y-6">
      <SectionHeading
        title={(
          <>
            Montar time
            <span className="ml-2 font-sans text-xs font-semibold text-smeargle-textDim/70">{team.length}/{TEAM_SIZE}</span>
          </>
        )}
        aside={(
          <div className="flex flex-wrap gap-2">
            <CopyShowdownButton getTeam={getTeam} disabled={team.length === 0} className="btn-outline cursor-pointer font-serif" />
            <button
              type="button"
              onClick={openManager}
              className="btn-outline cursor-pointer font-serif"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Salvar / Meus times
            </button>
          </div>
        )}
      />

      <TeamSlots team={team} selectedId={selected?.id} onSelect={setSelectedId} onRemove={removePokemon} />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <PokemonPicker
            pool={pool}
            onPick={addPokemon}
            excludedSpecies={takenSpecies}
            disabled={isFull}
            label="Adicionar Pokémon ao time"
            placeholder={isFull ? 'Time completo: remova um Pokémon para trocar' : 'Adicionar por nome ou número...'}
          />
          <CollectionPicks
            collections={collections}
            entryByName={entryByName}
            takenSpecies={takenSpecies}
            disabled={isFull}
            onPick={addPokemon}
          />
          {selected ? (
            <TeamMemberEditor key={selected.id} member={selected} onChange={updateSet} />
          ) : (
            <p className="px-1 py-2 font-reading text-sm text-ink-soft">
              Adicione um Pokémon para montar o set: item, natureza, EVs, IVs e golpes.
            </p>
          )}
        </div>

        <section className="paper-card p-4 pt-5 sm:p-5 sm:pt-6" aria-label="Análise do time">
          <div role="tablist" aria-label="Painéis de análise do time" className="isolate mb-4 flex flex-wrap gap-x-1 gap-y-2">
            {PANELS.map(({ key, label, icon: Icon }) => (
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
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          {team.length === 0 && activePanel !== 'sketch' ? (
            <p className="py-8 text-center font-reading text-sm text-ink-soft">
              Com um Pokémon no time, a análise aparece aqui. O esboço monta um time do zero.
            </p>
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

      <TeamManagerModal open={managerOpen} onClose={closeManager} session={session} team={team} onLoadTeam={loadTeam} />
    </div>
  );
}

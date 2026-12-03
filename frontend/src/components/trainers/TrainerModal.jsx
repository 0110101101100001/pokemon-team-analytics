import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calculator, ChevronLeft, ChevronRight, Loader2, TriangleAlert, X } from 'lucide-react';
import MoveAbilityModal from '../MoveAbilityModal';
import TrainerSprite from './TrainerSprite';
import BattlePicker from './BattlePicker';
import TrainerTeam from './TrainerTeam';
import { SpecialtyStamp, trainerBlobStyle } from './TrainerCard';
import { fetchTrainerTeams } from '../../services/trainers';
import { trapFocus, useModalBehavior } from '../../hooks/useModalBehavior';
import { calculatorTrainerHref } from '../../navigation/sections';
import {
  battleEntriesOf, battleKey, gameListOf, hasTeamVariants, positionLabel, resolveTrainerPokemon, roleLabel,
} from '../../utils/trainers';

const LABEL = 'font-reading text-xs font-semibold text-ink-soft';
const PILL = 'cursor-pointer rounded-sm border-[1.5px] px-3 py-1.5 font-reading text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt max-sm:min-h-11';
const PILL_ON = 'border-accent bg-accent/10 font-semibold text-ink';
const PILL_OFF = 'border-ink/35 font-medium text-ink hover:border-ink';
const NBSP = ' ';

// O rótulo já diz "Nível médio": o valor vai sem o "Nv.", com uma casa no formato pt-BR (13,5).
const formatLevel = (level) => (Math.round(level * 10) / 10).toLocaleString('pt-BR');

/**
 * Fatos da batalha escolhida em três mini-cards fixos (o papel e a região já estão no cabeçalho). A segunda linha
 * guarda o que antes tinha campo próprio: posição e insígnia no Local, a mecânica em Jogos, o ás no Nível médio.
 */
function battleFacts(battle, team) {
  const ace = team?.find((member) => member.isAce);
  return [
    { label: 'Local', value: battle.location ?? '—', note: [positionLabel(battle), battle.badge].filter(Boolean).join(' · ') },
    { label: 'Jogos', value: battle.games, note: battle.gimmick ? `Mecânica: ${battle.gimmick}` : '' },
    {
      label: 'Nível médio',
      value: battle.avgLevel != null ? formatLevel(battle.avgLevel) : '—',
      note: ace ? `Ás: ${ace.name} · Nv. ${ace.level}` : '',
    },
  ];
}

/** Três mini-cards de altura fixa: trocar de batalha não muda a altura do bloco. */
function FactCards({ facts }) {
  return (
    <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {facts.map(({ label, value, note }) => (
        <div key={label} className="flex h-[4.75rem] min-w-0 flex-col justify-center rounded-sm border border-ink/20 bg-paper-2/60 px-3">
          <dt className={LABEL}>{label}</dt>
          <dd className="truncate font-reading text-[15px] text-ink" title={value}>{value}</dd>
          <dd className="truncate font-reading text-xs text-ink-soft" title={note || undefined}>{note || NBSP}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Grupo de opções; `scroll`: no celular, uma linha só que rola na horizontal (os 13 jogos do Brock). */
function ChoiceGroup({ title, label, scroll = false, children }) {
  return (
    <section className="space-y-2">
      <h3 className={LABEL}>{title}</h3>
      <div
        role="group"
        aria-label={label}
        className={`flex flex-wrap gap-2 ${scroll ? 'max-sm:-mx-4 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-4 max-sm:[scrollbar-width:none] [&>*]:shrink-0' : ''}`}
      >
        {children}
      </div>
    </section>
  );
}

/** Times das batalhas do treinador, buscados ao abrir o modal (a lista da Liga vem sem eles). */
function useBattleTeams(battles) {
  const missing = useMemo(() => battles.filter((battle) => !battle.team).map((battle) => battle.id), [battles]);
  const [state, setState] = useState({ status: 'loading', teams: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (missing.length === 0) return undefined;
    let active = true;
    setState({ status: 'loading', teams: null });
    fetchTrainerTeams(missing)
      .then((teams) => active && setState({ status: 'ready', teams }))
      .catch(() => active && setState({ status: 'error', teams: null }));
    return () => { active = false; };
  }, [missing, attempt]);

  return {
    status: missing.length === 0 ? 'ready' : state.status,
    teamOf: (battle) => battle.team ?? state.teams?.get(battle.id) ?? null,
    retry: () => setAttempt((count) => count + 1),
  };
}

function TeamStatus({ status, onRetry }) {
  if (status === 'error') {
    return (
      <p role="alert" className="flex items-center gap-2 py-2 font-reading text-sm text-vermilion-deep">
        <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
        Não foi possível carregar o time.
        <button type="button" onClick={onRetry} className="cursor-pointer underline underline-offset-2">Tentar de novo</button>
      </p>
    );
  }
  return (
    <p className="flex items-center gap-2 py-2 font-reading text-sm text-umber">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      Chamando o time...
    </p>
  );
}

/**
 * Conteúdo da ficha de um treinador: o jogo (começa pelo da batalha inicial), a batalha e, quando ela tiver, a
 * variante do time (Rivais); os fatos e o time valem para a batalha escolhida. Remontado a cada treinador (key); o
 * modal em volta, não. Tocar num Pokémon abre a ficha dele por cima; tocar num golpe abre o golpe.
 */
function TrainerSheet({ trainer, initialBattleId, entryByName, onSelectPokemon, onSelectMove, titleId, closeButton, nav }) {
  const initial = trainer.battles.find((candidate) => candidate.id === initialBattleId) ?? trainer.battles[0];
  const games = useMemo(() => gameListOf(trainer.battles), [trainer.battles]);
  const [game, setGame] = useState(() => (games.includes(initial.gameList[0]) ? initial.gameList[0] : games[0]));
  const [selectedKey, setSelectedKey] = useState(() => battleKey(initial));
  const teams = useBattleTeams(trainer.battles);

  const gameBattles = useMemo(
    () => trainer.battles.filter((candidate) => candidate.gameList.includes(game)),
    [trainer.battles, game],
  );
  const entries = useMemo(() => battleEntriesOf(gameBattles), [gameBattles]);
  const entry = entries.find((candidate) => candidate.key === selectedKey) ?? entries[0];
  // A variante escolhida vale para as outras batalhas que a tiverem (o mesmo inicial do jogador).
  const [variant, setVariant] = useState(initial.teamVariant ?? null);
  const showVariants = hasTeamVariants(entry);
  const battle = (showVariants && entry.variants.find((candidate) => candidate.teamVariant === variant)) || entry.variants[0];
  const team = teams.teamOf(battle);
  const resolve = useCallback((slug) => resolveTrainerPokemon(entryByName, slug), [entryByName]);
  // Local (ou torneio) e papel; sem o local quando ele só repete o papel ("Elite Four · Elite 4").
  const sameAsRole = [battle.role, roleLabel(battle.role)].some((name) => name?.toLowerCase() === battle.location?.toLowerCase());
  const kicker = [!sameAsRole && battle.location, roleLabel(battle.role)].filter(Boolean).join(' · ');

  return (
    <>
      <header className="flex shrink-0 items-start gap-3 border-b-[1.5px] border-ink px-4 pb-3 pt-4 sm:gap-4 sm:px-6 sm:pb-4 sm:pt-5">
        <div className="relative isolate flex h-20 w-20 shrink-0 items-center justify-center sm:h-24 sm:w-24">
          <span aria-hidden="true" className="blob absolute -z-10 h-[90%] aspect-[1.1]" style={trainerBlobStyle(trainer)} />
          <TrainerSprite trainer={trainer} entryByName={entryByName} />
        </div>
        <div className="min-w-0 flex-1 pt-1">
          <p className="line-clamp-2 font-hand text-lg leading-tight text-ink-soft sm:truncate" title={kicker}>{kicker}</p>
          <h2 id={titleId} className="mt-0.5 truncate font-serif text-2xl font-black leading-tight tracking-tight text-ink sm:text-3xl">
            {trainer.name}
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <SpecialtyStamp type={battle.type} />
            <span className="font-reading text-sm text-ink-soft">{battle.region}</span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {nav && <div className="flex gap-1.5 max-sm:hidden">{nav}</div>}
          {closeButton}
        </div>
      </header>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 pb-6 pt-4 sm:px-6">
        {games.length > 1 && (
          <ChoiceGroup title="Jogo" label="Escolher o jogo" scroll>
            {games.map((candidate) => (
              <button
                key={candidate}
                type="button"
                aria-pressed={candidate === game}
                onClick={() => setGame(candidate)}
                className={`${PILL} ${candidate === game ? PILL_ON : PILL_OFF}`}
              >
                {candidate}
              </button>
            ))}
          </ChoiceGroup>
        )}

        <BattlePicker entries={entries} value={entry.key} onChange={setSelectedKey} />

        {showVariants && (
          <div className="space-y-2">
            <ChoiceGroup title="Variante do time" label="Escolher a variante do time">
              {entry.variants.map((candidate) => (
                <button
                  key={candidate.id}
                  type="button"
                  aria-pressed={candidate.id === battle.id}
                  onClick={() => setVariant(candidate.teamVariant)}
                  className={`${PILL} ${candidate.id === battle.id ? PILL_ON : PILL_OFF}`}
                >
                  {candidate.teamVariant ?? 'Padrão'}
                </button>
              ))}
            </ChoiceGroup>
            <p className="font-reading text-sm text-ink-soft">O time muda conforme a escolha do jogador no começo da aventura.</p>
          </div>
        )}

        <FactCards facts={battleFacts(battle, team)} />

        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className={LABEL}>Time · {team?.length ?? battle.teamSize} Pokémon</h3>
            <a href={calculatorTrainerHref(battle.id)} className="btn-action h-10 px-4 text-sm max-sm:h-11">
              <Calculator className="h-4 w-4" aria-hidden="true" />
              Abrir na Calculadora
            </a>
          </div>
          {team
            ? <TrainerTeam team={team} resolve={resolve} onSelectPokemon={onSelectPokemon} onSelectMove={onSelectMove} />
            : <TeamStatus status={teams.status} onRetry={teams.retry} />}
        </section>
      </div>

      {nav && (
        <footer className="flex shrink-0 gap-2 border-t-[1.5px] border-ink px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 sm:hidden">
          {nav}
        </footer>
      )}
    </>
  );
}

const NAV_BUTTON = 'inline-flex h-9 cursor-pointer items-center gap-1 rounded-sm border-[1.5px] border-ink/40 bg-paper px-2.5 font-reading text-sm text-ink transition-colors hover:border-ink hover:bg-paper-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text disabled:cursor-default disabled:opacity-40 max-sm:h-11 max-sm:flex-1 max-sm:justify-center';
const isTypingTarget = (element) => ['INPUT', 'TEXTAREA', 'SELECT'].includes(element?.tagName);

/**
 * Ficha do treinador em modal (bottom sheet de altura quase total no celular): cabeçalho fixo e um único corpo que
 * rola. Com mais de um treinador na lista atual, Anterior e Próximo (e ← →, fora dos seletores) andam por ela na ordem
 * da listagem, sem fechar o modal. `previous`/`next`: { slug, name } ou null.
 */
export default function TrainerModal({
  trainer, initialBattleId, entryByName, onSelectPokemon, onClose, previous = null, next = null, onNavigate,
}) {
  const [move, setMove] = useState(null);
  const titleId = useId();
  const closeRef = useRef(null);
  const dialogRef = useRef(null);
  useModalBehavior(onClose, closeRef);
  // Ao trocar de treinador o conteúdo é remontado e o botão em foco some: o foco fica no diálogo, para ← → seguirem.
  const firstSlug = useRef(trainer.slug);
  useEffect(() => {
    if (trainer.slug === firstSlug.current) return;
    if (!dialogRef.current?.contains(document.activeElement)) dialogRef.current?.focus({ preventScroll: true });
  }, [trainer.slug]);

  const hasNav = Boolean(previous || next);
  const onKeyDown = (event) => {
    trapFocus(event, dialogRef.current);
    if (!hasNav || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    if (event.altKey || event.ctrlKey || event.metaKey || isTypingTarget(event.target) || event.target.closest?.('[data-arrow-keys]')) return;
    const target = event.key === 'ArrowLeft' ? previous : next;
    if (!target) return;
    event.preventDefault();
    onNavigate(target.slug);
  };

  const nav = hasNav && (
    <>
      <button type="button" onClick={() => onNavigate(previous.slug)} disabled={!previous} title={previous?.name} className={NAV_BUTTON}>
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Anterior
      </button>
      <button type="button" onClick={() => onNavigate(next.slug)} disabled={!next} title={next?.name} className={NAV_BUTTON}>
        Próximo
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </>
  );

  const closeButton = (
    <button
      ref={closeRef}
      type="button"
      onClick={onClose}
      aria-label="Fechar"
      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm border-[1.5px] border-ink bg-paper text-ink transition-colors hover:bg-paper-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text max-sm:h-11 max-sm:w-11"
    >
      <X className="h-5 w-5" aria-hidden="true" />
    </button>
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[45] flex items-center justify-center bg-scrim p-4 animate-fade-in motion-reduce:animate-none max-sm:items-end max-sm:p-0 md:bg-scrim/80 sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="paper-card relative flex max-h-[90vh] focus:outline-none w-full max-w-4xl flex-col shadow-panel animate-bubble-pop motion-reduce:animate-none max-sm:h-[calc(100dvh-env(safe-area-inset-top)-0.75rem)] max-sm:max-h-none max-sm:rounded-b-none max-sm:border-b-0"
      >
        <TrainerSheet
          key={trainer.slug}
          trainer={trainer}
          initialBattleId={initialBattleId}
          entryByName={entryByName}
          onSelectPokemon={onSelectPokemon}
          onSelectMove={setMove}
          titleId={titleId}
          closeButton={closeButton}
          nav={nav}
        />
      </div>

      {move && <MoveAbilityModal kind="move" name={move} onClose={() => setMove(null)} />}
    </div>,
    document.body,
  );
}

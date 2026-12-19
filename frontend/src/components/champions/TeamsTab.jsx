import { useMemo, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { EmptyState, HEADING, Moves, NUM, SEARCH, Sprite, TEXT_BUTTON, pct, useMoveTypes } from './championsUi';
import TeamActions from './TeamActions';
import { itemSpriteUrl } from '../../services/api';
import { daysAgo, filterTeams, placingLabel } from '../../utils/championsTeam';

const PAGE_SIZE = 20;
const integer = new Intl.NumberFormat('pt-BR');

const memberEntry = (entryOf, member) => entryOf(member.form) ?? entryOf(member.species);

function TeamSprites({ pokemon, entryOf, size = 'h-9 w-9' }) {
  return (
    <span className="flex items-center">
      {pokemon.map((member) => (
        <Sprite key={member.form} entry={memberEntry(entryOf, member)} title={member.form} size={size} />
      ))}
      <span className="sr-only">{pokemon.map((member) => member.form).join(', ')}</span>
    </span>
  );
}

function Record({ team }) {
  return (
    <span className={NUM}>
      <span className="text-good">{team.wins}</span>
      <span className="text-ink-soft">-{team.losses}{team.ties ? `-${team.ties}` : ''}</span>
    </span>
  );
}

/** Filtro por arquétipo: o % dos melhores times que têm cada um. Clicar no ativo tira o filtro. */
function Archetypes({ stats, top, active, onSelect }) {
  if (!stats.length) return null;
  return (
    <section aria-labelledby="champions-archetypes" className="space-y-2 [grid-area:arch]">
      <h2 id="champions-archetypes" className={HEADING}>Arquétipos</h2>
      <ul className="grid grid-cols-2 gap-1 sm:grid-cols-4">
        {stats.map((stat) => {
          const pressed = active === stat.key;
          return (
            <li key={stat.key}>
              <button
                type="button"
                aria-pressed={pressed}
                onClick={() => onSelect(pressed ? '' : stat.key)}
                title={`${stat.teams} dos ${top} melhores times`}
                className={`block w-full cursor-pointer rounded-sm border px-2.5 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt ${
                  pressed ? 'border-accent' : 'border-transparent hover:border-line'
                }`}
              >
                <span className="flex items-baseline justify-between gap-2 font-reading text-sm">
                  <span className={`truncate ${pressed ? 'font-semibold text-accent-text' : 'text-ink'}`}>{stat.label}</span>
                  <span className={`${NUM} shrink-0 text-ink-soft`}>{pct(stat.percent, 0)}</span>
                </span>
                <span className="mt-1.5 block h-0.5 bg-line">
                  <span className={`block h-full ${pressed ? 'bg-accent' : 'bg-ink-soft'}`} style={{ width: `${Math.min(stat.percent, 100)}%` }} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="px-2.5 font-reading text-xs text-muted">
        % dos {top} melhores times. Um time pode ter mais de um arquétipo, então a soma passa de 100%.
      </p>
    </section>
  );
}

function Combos({ id, title, combos, entryOf }) {
  if (!combos.length) return null;
  return (
    <section aria-labelledby={id} className="min-w-0 space-y-2">
      <h2 id={id} className={HEADING}>{title}</h2>
      <ol className="space-y-2">
        {combos.map((combo) => (
          <li key={combo.pokemon.join('|')} title={combo.pokemon.join(' + ')}>
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center">
                {combo.pokemon.map((name) => <Sprite key={name} entry={entryOf(name)} title={name} />)}
                <span className="sr-only">{combo.pokemon.join(', ')}</span>
              </span>
              <span className={`${NUM} text-sm text-ink`}>{pct(combo.percent)}</span>
            </div>
            <span className="mt-1 block h-0.5 bg-line">
              <span className="block h-full bg-ink-soft" style={{ width: `${Math.min(combo.percent, 100)}%` }} />
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function SetList({ team, entryOf, typeOf }) {
  return (
    <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2 2xl:grid-cols-3">
      {team.pokemon.map((member) => (
        <li key={member.form} className="flex min-w-0 gap-2">
          <Sprite entry={memberEntry(entryOf, member)} size="h-10 w-10" />
          <div className="min-w-0 flex-1 space-y-1 font-reading text-xs text-ink-soft">
            <p className="flex min-w-0 items-center gap-1">
              <span className="truncate text-sm text-ink">{member.form}</span>
              {member.item && (
                <>
                  <img src={itemSpriteUrl(member.item)} alt="" loading="lazy" className="h-5 w-5 shrink-0 [image-rendering:pixelated]" />
                  <span className="truncate">{member.item}</span>
                </>
              )}
            </p>
            <p className="truncate">{[member.ability, member.nature && `${member.nature} Nature`].filter(Boolean).join(' · ')}</p>
            <Moves moves={member.moves} typeOf={typeOf} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Uma linha por time: os 6 sprites, o jogador com a campanha e o torneio. A linha inteira abre os sets e as ações;
 * no celular os sprites descem para baixo do nome.
 */
function TeamRow({ team, position, entryOf, typeOf, formatId, onOpenTeam }) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = `team-${team.tournament_id}-${team.player_id}`;
  const where = team.tournament
    ? [team.tournament.name, placingLabel(team.placing), daysAgo(team.tournament.date)].filter(Boolean).join(' · ')
    : null;

  return (
    <li>
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        aria-controls={detailsId}
        className="grid w-full cursor-pointer grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-1 py-2.5 text-left transition-colors hover:bg-ink/[0.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt sm:grid-cols-[2rem_auto_minmax(0,1fr)_auto]"
      >
        <span className={`${NUM} col-start-1 row-start-1 text-sm text-ink-soft`}>{position}</span>
        <span className="col-start-2 row-start-2 sm:row-start-1">
          <TeamSprites pokemon={team.pokemon} entryOf={entryOf} />
        </span>
        <span className="col-start-2 row-start-1 min-w-0 font-reading sm:col-start-3">
          <span className="block truncate text-sm text-ink">
            <strong className="font-semibold">{team.player_name}</strong>
            {team.country && <span className="text-muted"> {team.country}</span>}
            <span className="text-ink-soft"> · </span>
            <Record team={team} />
          </span>
          {where && <span className="block truncate text-xs text-ink-soft" title={team.tournament.name}>{where}</span>}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`col-start-3 row-start-1 h-4 w-4 text-ink-soft transition-transform motion-reduce:transition-none sm:col-start-4 ${expanded ? 'rotate-180' : ''}`}
        />
      </button>
      {expanded && (
        <div id={detailsId} className="space-y-4 px-1 pb-4 pt-2 sm:pl-12">
          <SetList team={team} entryOf={entryOf} typeOf={typeOf} />
          <TeamActions team={team} entryOf={entryOf} formatId={formatId} onOpenTeam={onOpenTeam} />
        </div>
      )}
    </li>
  );
}

/** Lista dos melhores times (top 200 pelo score), com filtro de Pokémon e páginas de 20. */
function BestTeams({ teams, archetype, archetypeLabel, onClearArchetype, entryOf, formatId, onOpenTeam }) {
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(0);
  const typeOf = useMoveTypes();
  const rows = useMemo(() => filterTeams(teams, { archetype, pokemon: term.trim() }), [teams, archetype, term]);
  const species = useMemo(
    () => [...new Set(teams.flatMap((team) => team.pokemon.map((member) => member.species)))].sort(),
    [teams],
  );
  const positions = useMemo(() => new Map(teams.map((team, index) => [team, index + 1])), [teams]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);

  return (
    <section aria-labelledby="champions-best" className="min-w-0 space-y-2 [grid-area:list]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="champions-best" className={HEADING}>Melhores times</h2>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {archetype && (
            <button type="button" onClick={onClearArchetype} className={`${TEXT_BUTTON} inline-flex items-center gap-1.5 border-accent text-accent-text`}>
              {archetypeLabel} <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">Tirar o filtro de arquétipo</span>
            </button>
          )}
          <input
            type="search"
            list="champions-team-species"
            value={term}
            onChange={(e) => { setTerm(e.target.value); setPage(0); }}
            placeholder="Filtrar por Pokémon"
            aria-label="Filtrar os times por Pokémon"
            className={`${SEARCH} flex-1 sm:w-56 sm:flex-none`}
          />
          <datalist id="champions-team-species">
            {species.map((name) => <option key={name} value={name} />)}
          </datalist>
        </div>
      </div>
      {visible.length === 0 ? (
        <EmptyState>Nenhum time com esses filtros.</EmptyState>
      ) : (
        <ol className="divide-y divide-line border-y border-line">
          {visible.map((team) => (
            <TeamRow
              key={`${team.tournament_id}|${team.player_id}`}
              team={team}
              position={positions.get(team)}
              entryOf={entryOf}
              typeOf={typeOf}
              formatId={formatId}
              onOpenTeam={onOpenTeam}
            />
          ))}
        </ol>
      )}
      {pages > 1 && (
        <div className="flex items-center justify-between gap-2">
          <span className={`${NUM} text-xs text-muted`}>
            {current * PAGE_SIZE + 1}–{Math.min((current + 1) * PAGE_SIZE, rows.length)} de {rows.length}
          </span>
          <span className="flex gap-2">
            {current > 0 && <button type="button" onClick={() => setPage(current - 1)} className={TEXT_BUTTON}>Anterior</button>}
            {current < pages - 1 && <button type="button" onClick={() => setPage(current + 1)} className={TEXT_BUTTON}>Próxima</button>}
          </span>
        </div>
      )}
    </section>
  );
}

function Highlights({ highlights }) {
  const { top_pokemon: pokemon, top_mega: mega } = highlights ?? {};
  if (!pokemon && !mega) return null;
  return (
    <p className="font-reading text-sm text-ink-soft">
      {pokemon && <>{pokemon.pokemon} está em <span className={NUM}>{pct(pokemon.percent, 0)}</span> dos melhores times</>}
      {pokemon && mega && '; '}
      {mega && <>a Mega mais usada é {mega.pokemon}, em <span className={NUM}>{pct(mega.percent, 0)}</span></>}
      .
    </p>
  );
}

/**
 * Aba Times: arquétipos e a lista dos melhores times à esquerda (~70%), pares e núcleos à direita. No celular os
 * pares e os núcleos vão para depois da lista, lado a lado.
 */
export default function TeamsTab({ singles, data, entryOf, formatId, onOpenTeam }) {
  const [archetype, setArchetype] = useState('');
  const { summary } = data;
  if (!summary || !data.teams.length) {
    return (
      <EmptyState>
        {singles
          ? 'Não há times de torneio de singles: o Limitless só publica listas de times de duplas (VGC).'
          : 'Nenhum time de torneio importado para este formato.'}
      </EmptyState>
    );
  }
  const label = summary.archetypes.find((stat) => stat.key === archetype)?.label;

  return (
    <div className="space-y-5">
      <header className="space-y-0.5">
        <p className="font-reading text-base text-ink">
          <span className={`${NUM} font-semibold`}>{integer.format(summary.teams)}</span> times de{' '}
          <span className={`${NUM} font-semibold`}>{summary.tournaments}</span> torneios nos últimos 28 dias
        </p>
        <Highlights highlights={summary.highlights} />
      </header>
      <div className="grid gap-x-10 gap-y-8 [grid-template-areas:'arch'_'list'_'side'] lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] lg:[grid-template-areas:'arch_side'_'list_side']">
        <Archetypes stats={summary.archetypes} top={summary.top_size} active={archetype} onSelect={setArchetype} />
        <aside className="grid grid-cols-2 gap-x-6 gap-y-8 [grid-area:side] lg:grid-cols-1 lg:self-start">
          <Combos id="champions-pairs" title="Pares" combos={summary.pairs} entryOf={entryOf} />
          <Combos id="champions-cores" title="Núcleos" combos={summary.cores} entryOf={entryOf} />
          <p className="col-span-2 font-reading text-xs text-muted lg:col-span-1">
            % de todos os {integer.format(summary.teams)} times de torneio. As Megas contam pela espécie.
          </p>
        </aside>
        <BestTeams
          teams={data.teams}
          archetype={archetype}
          archetypeLabel={label}
          onClearArchetype={() => setArchetype('')}
          entryOf={entryOf}
          formatId={formatId}
          onOpenTeam={onOpenTeam}
        />
      </div>
    </div>
  );
}

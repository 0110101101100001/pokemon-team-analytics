import { useEffect, useMemo, useState } from 'react';
import BrushLoader from '../BrushLoader';
import ChampionsSpeed from './ChampionsSpeed';
import { EmptyState, NUM, ShareBars, Sprite, SourceLine, TEXT_BUTTON, formatDate, pct } from './championsUi';
import {
  CHAMPIONS_SOURCE, PIKALYTICS_SOURCE, baseSpecies, fetchChampionsBuilds, fetchChampionsRoster, fetchChampionsUsage,
  fetchChampionsStats, isMega,
} from '../../services/championsMeta';
import { MEGAS } from '../../utils/megas';
import { entriesBySmogonName, megaByStone } from '../../utils/champions';
import { formatPoints, natureShares, showdownBuildText, spreadShares, topShares } from '../../utils/championsStats';
import { resolveSmogonName } from '../../utils/smogon';

const TOP = 6;
const STONE_BY_MEGA = new Map([...megaByStone(MEGAS)].map(([stone, mega]) => [mega, stone]));
const SPEED_BY_MEGA = new Map(MEGAS.map((mega) => [mega.name, mega.stats[5]]));
const toSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** Megas da espécie no formato: as que têm uso próprio no chaos e as que aparecem nas builds com a Mega Stone. */
function megasOf(species, usageNames, builds) {
  const items = new Set(builds.map((build) => build.item));
  return [...STONE_BY_MEGA]
    .filter(([mega, stone]) => baseSpecies(mega) === species && (usageNames.has(mega) || items.has(stone)))
    .map(([mega]) => mega)
    .sort();
}

async function loadPokemon(variety, formatId) {
  const [roster, usage] = await Promise.all([fetchChampionsRoster(formatId), fetchChampionsUsage(formatId)]);
  const usageNames = new Set(usage.rows.map((row) => row.name));
  const resolved = resolveSmogonName(variety, [...roster.map((row) => row.pokemon), ...usageNames, ...STONE_BY_MEGA.keys()]);
  const species = resolved && baseSpecies(resolved);
  if (!species || !roster.some((row) => row.pokemon === species)) return { status: 'illegal' };
  const builds = await fetchChampionsBuilds(`${formatId}|${species}`).catch(() => []);
  return {
    status: 'ready', species, usageNames, builds, usageDate: usage.date,
    megas: megasOf(species, usageNames, builds), startForm: isMega(resolved) ? resolved : species,
  };
}

function FormToggle({ options, value, onChange }) {
  return (
    <span role="group" aria-label="Forma" className="inline-flex divide-x divide-line overflow-hidden rounded-sm border border-line">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`h-8 cursor-pointer px-3 font-reading text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt ${
            value === option.value ? 'bg-accent/10 font-semibold text-accent-text' : 'text-ink-soft hover:text-ink'
          }`}
        >
          {option.label}
        </button>
      ))}
    </span>
  );
}

function BuildCard({ build, species, onOpenItem, onOpenAbility, onOpenMove }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = () => navigator.clipboard?.writeText(showdownBuildText(species, build)).then(() => setCopied(true)).catch(() => {});
  const link = 'cursor-pointer text-left text-ink hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';
  return (
    <li className="space-y-2 bg-surface p-3">
      <p className="flex items-baseline justify-between gap-2 font-reading text-sm">
        <span className="font-semibold text-ink">Set {build.rank}</span>
        <span className={`${NUM} text-ink-soft`}>{pct(build.share_pct)} dos times</span>
      </p>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 font-reading text-sm">
        <dt className="text-ink-soft">Item</dt>
        <dd className="truncate">{build.item ? <button type="button" onClick={() => onOpenItem(build.item)} className={link}>{build.item}</button> : '—'}</dd>
        <dt className="text-ink-soft">Habilidade</dt>
        <dd className="truncate">{build.ability ? <button type="button" onClick={() => onOpenAbility(build.ability)} className={link}>{build.ability}</button> : '—'}</dd>
      </dl>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-0.5 font-reading text-sm">
        {build.moves.map((move) => (
          <li key={move} className="truncate"><button type="button" onClick={() => onOpenMove(move)} className={link}>{move}</button></li>
        ))}
      </ul>
      <button type="button" onClick={copy} className={`${TEXT_BUTTON} h-8 text-xs`} aria-live="polite">
        {copied ? 'Copiado' : 'Copiar para Showdown'}
      </button>
    </li>
  );
}

/** Seção Builds no modo Champions: sets do Pikalytics, distribuição do chaos, parceiros e velocidade. */
export default function ChampionsBuilds({
  variety, displayName, formatId, formatLabel, baseSpeed, entries, onOpenItem, onOpenAbility, onOpenMove, onSelectPokemon,
}) {
  const [data, setData] = useState({ status: 'loading' });
  const [form, setForm] = useState(null);
  const [stats, setStats] = useState({ status: 'idle' });

  useEffect(() => {
    let active = true;
    setData({ status: 'loading' });
    setForm(null);
    loadPokemon(variety, formatId)
      .then((loaded) => { if (active) { setData(loaded); setForm(loaded.startForm ?? null); } })
      .catch(() => { if (active) setData({ status: 'error' }); });
    return () => { active = false; };
  }, [variety, formatId]);

  useEffect(() => {
    if (data.status !== 'ready' || !form) return undefined;
    if (!data.usageNames.has(form)) {
      setStats({ status: 'done', value: null });
      return undefined;
    }
    const controller = new AbortController();
    setStats({ status: 'loading' });
    fetchChampionsStats(form, formatId, { signal: controller.signal })
      .then((value) => { if (!controller.signal.aborted) setStats({ status: 'done', value }); })
      .catch(() => { if (!controller.signal.aborted) setStats({ status: 'done', value: null }); });
    return () => controller.abort();
  }, [data, form, formatId]);

  const value = stats.value;
  const mates = useMemo(() => topShares(value?.teammates, TOP), [value]);
  // `entries`: as entradas da grade por nome (Map), como a ficha recebe.
  const entryOf = useMemo(() => entriesBySmogonName([...(entries?.values() ?? [])], mates.map((mate) => mate.name)), [entries, mates]);

  if (data.status === 'loading') return <BrushLoader label="Carregando as builds do Champions..." className="py-8" />;
  if (data.status === 'error') return <EmptyState>Não foi possível consultar os dados do Champions agora. Tente de novo em instantes.</EmptyState>;
  if (data.status === 'illegal') return <EmptyState>Não está liberado em {formatLabel}.</EmptyState>;

  const megaForm = form !== data.species;
  const stone = megaForm ? STONE_BY_MEGA.get(form) : null;
  const megaStones = new Set(data.megas.map((mega) => STONE_BY_MEGA.get(mega)));
  const builds = data.builds.filter((build) => (megaForm ? build.item === stone : !megaStones.has(build.item)));
  const speed = megaForm ? SPEED_BY_MEGA.get(toSlug(form)) : baseSpeed;
  const distributions = value && [
    { title: 'Golpes', shares: topShares(value.moves, TOP), onSelect: onOpenMove },
    { title: 'Itens', shares: topShares(value.items, TOP), onSelect: onOpenItem },
    { title: 'Habilidades', shares: topShares(value.abilities, TOP), onSelect: onOpenAbility },
    { title: 'Naturezas', shares: natureShares(value.spreads, TOP) },
    { title: 'Pontos de atributo', shares: spreadShares(value.spreads, TOP), render: (spread) => `${spread.nature} · ${formatPoints(spread.points)}` },
  ].filter((group) => group.shares.length);
  const nothing = !builds.length && !value && stats.status === 'done';

  return (
    <div className="space-y-5">
      {data.megas.length > 0 && (
        <FormToggle
          value={form}
          onChange={setForm}
          options={[{ value: data.species, label: 'Base' }, ...data.megas.map((mega) => ({ value: mega, label: mega.replace(`${data.species}-`, '').replace(/-/g, ' ') }))]}
        />
      )}

      {nothing && <EmptyState>Sem builds nem uso registrados de {megaForm ? form : displayName} em {formatLabel}.</EmptyState>}

      {builds.length > 0 && (
        <section aria-labelledby="champions-sets" className="space-y-2">
          <h3 id="champions-sets" className="font-reading text-sm font-semibold text-ink">Builds sugeridas</h3>
          <ol className="grid gap-px overflow-hidden rounded-sm border border-line bg-line md:grid-cols-3">
            {builds.slice(0, 3).map((build) => (
              <BuildCard key={build.rank} build={build} species={data.species} onOpenItem={onOpenItem} onOpenAbility={onOpenAbility} onOpenMove={onOpenMove} />
            ))}
          </ol>
          {megaForm && <p className="font-reading text-xs text-muted">{stone} é obrigatória nos sets da forma Mega.</p>}
        </section>
      )}

      {stats.status === 'loading' && <BrushLoader label="Carregando a distribuição..." className="py-6" />}

      {distributions?.length > 0 && (
        <section aria-labelledby="champions-distribution" className="space-y-3">
          <h3 id="champions-distribution" className="font-reading text-sm font-semibold text-ink">Distribuição</h3>
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {distributions.map((group) => (
              <div key={group.title} className="space-y-2">
                <h4 className="font-reading text-xs font-semibold text-ink-soft">{group.title}</h4>
                <ShareBars shares={group.shares} onSelect={group.onSelect} render={group.render} />
              </div>
            ))}
          </div>
        </section>
      )}

      {mates.length > 0 && (
        <section aria-labelledby="champions-mates" className="space-y-2">
          <h3 id="champions-mates" className="font-reading text-sm font-semibold text-ink">Parceiros de time</h3>
          <ol className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-3">
            {mates.map((mate) => {
              const entry = entryOf(mate.name);
              return (
                <li key={mate.name} className="bg-surface">
                  <button
                    type="button"
                    onClick={() => entry && onSelectPokemon?.(entry.name)}
                    className="flex w-full cursor-pointer items-center gap-2 px-2 py-1.5 text-left hover:bg-ink/[0.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt"
                  >
                    <Sprite entry={entry} />
                    <span className="min-w-0 flex-1 truncate font-reading text-sm text-ink">{mate.name}</span>
                    <span className={`${NUM} text-sm text-ink-soft`}>{pct(mate.percent, 0)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="font-reading text-xs text-muted">% dos times com {megaForm ? form : data.species} que também levam o parceiro.</p>
        </section>
      )}

      <ChampionsSpeed base={speed} spreads={value?.spreads} />

      <SourceLine>
        {builds.length > 0 && `Builds: ${PIKALYTICS_SOURCE}, listas de times de torneio, snapshot de ${formatDate(builds[0].snapshot_date)}; o Pikalytics não publica natureza e pontos por set. `}
        {value && `Distribuição e parceiros: ${CHAMPIONS_SOURCE}, ${formatDate(value.date)}. Os pontos de atributo do Champions vão de 0 a 32 por atributo (66 no total), como o Showdown registra nos formatos do Champions.`}
      </SourceLine>
    </div>
  );
}

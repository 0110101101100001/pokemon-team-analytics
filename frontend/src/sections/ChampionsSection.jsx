import { useEffect, useMemo, useState } from 'react';
import SectionHeading from '../components/layout/SectionHeading';
import BrushLoader from '../components/BrushLoader';
import { thumbnailSpriteUrl } from '../services/api';
import {
  CHAMPIONS_SOURCE, fetchChampionsTeams, fetchChampionsUsage, fetchChampionsWinRates, isMega,
} from '../services/championsMeta';
import { useChampionsFormats } from '../hooks/useChampionsFormats';
import { entriesBySmogonName, topCores, weightedShares } from '../utils/champions';

const FIELD = 'h-9 cursor-pointer rounded-sm border-[1.5px] border-ink bg-paper px-3 font-reading text-sm font-medium text-ink focus:border-paint-cobalt focus:outline-none focus:ring-2 focus:ring-paint-cobalt/40';
const RANKING_STEP = 30;
const percent = (value, digits = 1) => (value == null ? '—' : `${value.toFixed(digits)}%`);

function PokemonName({ name, entryOf, onSelectPokemon }) {
  const entry = entryOf(name);
  const content = (
    <>
      {entry && <img src={thumbnailSpriteUrl(entry.id)} alt="" loading="lazy" className="h-8 w-8 shrink-0 object-contain [image-rendering:pixelated]" />}
      <span className="truncate">{name}</span>
    </>
  );
  if (!entry) return <span className="flex min-w-0 items-center gap-2 font-reading text-sm text-ink">{content}</span>;
  return (
    <button
      type="button"
      onClick={() => onSelectPokemon(entry)}
      className="flex min-w-0 cursor-pointer items-center gap-2 rounded-sm text-left font-reading text-sm text-ink hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
    >
      {content}
    </button>
  );
}

function ShareList({ title, shares }) {
  if (shares.length === 0) return null;
  return (
    <section className="space-y-2">
      <h2 className="section-title !mb-0">{title}</h2>
      <ol className="divide-y divide-line rounded-md border border-line bg-paper">
        {shares.map(({ name, percent: value }) => (
          <li key={name} className="flex items-center justify-between gap-3 px-3 py-2 font-reading text-sm">
            <span className="text-ink">{name}</span>
            <span className="font-mono tabular-nums text-ink-soft">{percent(value)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Referência do Pokémon Champions: ranking, Megas, pares, itens, habilidades e times de torneio de um formato. */
export default function ChampionsSection({ pokemonList, onSelectPokemon }) {
  const { formats, error: formatsError } = useChampionsFormats();
  const [chosen, setChosen] = useState(null);
  const format = formats?.find((row) => row.id === chosen) ?? formats?.[0] ?? null;
  const [data, setData] = useState({ status: 'idle' });
  const [shown, setShown] = useState(RANKING_STEP);

  useEffect(() => {
    if (!format) return undefined;
    let active = true;
    setData({ status: 'loading' });
    setShown(RANKING_STEP);
    fetchChampionsUsage(format.id)
      .then(async (usage) => {
        const [rates, teams] = await Promise.all([
          usage.date ? fetchChampionsWinRates(`${format.id}|${usage.date}`) : {},
          fetchChampionsTeams(format.id),
        ]);
        if (active) setData({ status: 'done', ...usage, rates, teams });
      })
      .catch(() => { if (active) setData({ status: 'error' }); });
    return () => { active = false; };
  }, [format]);

  const rows = useMemo(() => (data.status === 'done' ? data.rows : []), [data]);
  const entryOf = useMemo(
    () => entriesBySmogonName(pokemonList, [...rows.map((row) => row.name), ...(data.teams ?? []).flatMap((team) => team.pokemon.map((member) => member.name))]),
    [pokemonList, rows, data.teams],
  );
  const megas = useMemo(() => rows.filter((row) => isMega(row.name)).slice(0, 10), [rows]);
  const cores = useMemo(() => topCores(rows, 10), [rows]);
  const items = useMemo(() => weightedShares(rows, 'items', 10), [rows]);
  const abilities = useMemo(() => weightedShares(rows, 'abilities', 10), [rows]);

  const aside = formats?.length > 0 && (
    <select value={format?.id ?? ''} onChange={(e) => setChosen(e.target.value)} aria-label="Formato do Champions" className={FIELD}>
      {formats.map((row) => <option key={row.id} value={row.id}>{row.optionLabel}</option>)}
    </select>
  );
  const subtitle = data.status === 'done' && data.date
    ? `Uso: ${CHAMPIONS_SOURCE}, ${data.date}, partidas do simulador, não do ranked do jogo. Win rate e times: Pikalytics.`
    : null;

  let body;
  if (formats?.length === 0) {
    body = (
      <p className="rounded-md border border-line bg-paper p-6 text-center font-reading text-sm text-brown">
        {formatsError ? 'Não foi possível consultar os dados do Champions agora. Tente de novo em instantes.' : 'Os dados do Pokémon Champions ainda não foram importados.'}
      </p>
    );
  } else if (!formats || data.status === 'loading' || data.status === 'idle') {
    body = <BrushLoader label="Carregando o uso no Champions..." className="py-12" />;
  } else if (data.status === 'error') {
    body = <p className="rounded-md border border-line bg-paper p-6 text-center font-reading text-sm text-brown">Não foi possível carregar este formato agora.</p>;
  } else if (rows.length === 0) {
    body = <p className="rounded-md border border-line bg-paper p-6 text-center font-reading text-sm text-brown">Sem dados de uso para {format.label}.</p>;
  } else {
    body = (
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="champions-ranking" className="space-y-2">
          <h2 id="champions-ranking" className="section-title !mb-0">Ranking de uso</h2>
          <table className="w-full table-fixed rounded-md border border-line bg-paper font-reading text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-soft">
                <th scope="col" className="w-10 px-3 py-2 font-semibold">#</th>
                <th scope="col" className="px-3 py-2 font-semibold">Pokémon</th>
                <th scope="col" className="w-20 px-3 py-2 text-right font-semibold">Uso</th>
                <th scope="col" className="w-24 px-3 py-2 text-right font-semibold">Win rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.slice(0, shown).map((row, index) => (
                <tr key={row.name}>
                  <td className="px-3 py-1.5 font-mono tabular-nums text-ink-soft">{index + 1}</td>
                  <td className="px-3 py-1.5"><PokemonName name={row.name} entryOf={entryOf} onSelectPokemon={onSelectPokemon} /></td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums">{percent(row.usage_percent)}</td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums text-ink-soft">{percent(data.rates[row.name])}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {shown < rows.length && (
            <button type="button" onClick={() => setShown((count) => count + RANKING_STEP)} className="btn-action">
              Mostrar mais {Math.min(RANKING_STEP, rows.length - shown)}
            </button>
          )}
        </section>

        <div className="space-y-6">
          {megas.length > 0 && (
            <section aria-labelledby="champions-megas" className="space-y-2">
              <h2 id="champions-megas" className="section-title !mb-0">Megas mais usadas</h2>
              <ol className="divide-y divide-line rounded-md border border-line bg-paper">
                {megas.map((row) => (
                  <li key={row.name} className="flex items-center justify-between gap-3 px-3 py-1.5">
                    <PokemonName name={row.name} entryOf={entryOf} onSelectPokemon={onSelectPokemon} />
                    <span className="font-mono text-sm tabular-nums text-ink-soft">{percent(row.usage_percent)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {cores.length > 0 && (
            <section aria-labelledby="champions-cores" className="space-y-2">
              <h2 id="champions-cores" className="section-title !mb-0">Pares mais frequentes</h2>
              <ol className="divide-y divide-line rounded-md border border-line bg-paper">
                {cores.map(({ pokemon: [first, second], percent: value }) => (
                  <li key={`${first}|${second}`} className="flex items-center justify-between gap-3 px-3 py-2 font-reading text-sm">
                    <span className="min-w-0 truncate text-ink">{first} + {second}</span>
                    <span className="font-mono tabular-nums text-ink-soft">{percent(value)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <ShareList title="Itens mais usados" shares={items} />
          <ShareList title="Habilidades mais usadas" shares={abilities} />
        </div>

        {data.teams.length > 0 && (
          <section aria-labelledby="champions-teams" className="space-y-2 lg:col-span-2">
            <h2 id="champions-teams" className="section-title !mb-0">Times de torneio</h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {data.teams.map((team) => (
                <li key={`${team.event}|${team.player}`} className="rounded-md border border-line bg-paper p-3">
                  <p className="font-reading text-sm text-ink">
                    <strong className="font-semibold">{team.player ?? 'Sem nome'}</strong>
                    <span className="font-mono tabular-nums text-ink-soft"> · {team.record}</span>
                  </p>
                  <p className="mb-2 truncate font-reading text-xs text-ink-soft">
                    {team.source_url ? <a href={team.source_url} target="_blank" rel="noreferrer" className="hover:underline">{team.event}</a> : team.event}
                  </p>
                  <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3">
                    {team.pokemon.map((member) => (
                      <li key={member.name} className="min-w-0">
                        <PokemonName name={member.name} entryOf={entryOf} onSelectPokemon={onSelectPokemon} />
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <SectionHeading title="Pokémon Champions" subtitle={subtitle} aside={aside} />
      {body}
    </div>
  );
}

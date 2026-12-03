import { memo, useCallback, useId, useMemo, useState } from 'react';
import { ChevronDown, Heart, History, Loader2, NotebookPen } from 'lucide-react';
import { BrushUnderline } from '../InkDecor';
import { thumbnailSpriteUrl } from '../../services/api';
import { formatSlug } from '../../utils/filters';
import { readStored, writeStored } from '../../utils/browserStorage';
import { speciesOf } from '../../utils/teamScore';
import { useSavedBuilds } from '../../hooks/useSavedBuilds';
import { entryForBuild, setFromBuild } from '../../utils/builds';

const SOURCES = [
  { key: 'favorites', label: 'Favoritos', icon: Heart, empty: 'Nenhum favorito ainda. Toque no coração de um card da Pokédex.' },
  { key: 'history', label: 'Vistos recentemente', icon: History, empty: 'Nenhuma ficha visitada ainda. As que você abrir na Pokédex aparecem aqui.' },
  { key: 'builds', label: 'Builds salvas', icon: NotebookPen, empty: 'Nenhuma build salva ainda. Salve uma na aba Builds da ficha ou na Calculadora.' },
];

const BUTTON_CLASS = 'flex cursor-pointer flex-col items-center rounded-md border border-transparent px-1 py-1 transition-colors hover:border-smeargle-olive/50 hover:bg-smeargle-olive/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-transparent disabled:hover:bg-transparent';

// Aberto ou fechado fica lembrado neste navegador; sem acesso ao armazenamento, começa aberto.
const OPEN_KEY = 'smearglepedia:team-collection-picks-open';

const readOpen = () => readStored(OPEN_KEY) !== 'false';
const saveOpen = (open) => writeStored(OPEN_KEY, String(open));

/** Atalhos para montar o time a partir dos favoritos, das fichas vistas recentemente e das builds salvas. */
function CollectionPicks({ collections, entryByName, takenSpecies, disabled, onPick, userId = null, onPickBuild }) {
  const [open, setOpen] = useState(readOpen);
  const [source, setSource] = useState('favorites');
  const panelId = useId();

  const toggleOpen = useCallback(() => {
    setOpen((current) => {
      saveOpen(!current);
      return !current;
    });
  }, []);
  const active = SOURCES.find((option) => option.key === source);
  const sources = onPickBuild ? SOURCES : SOURCES.filter((option) => option.key !== 'builds');
  const builds = useSavedBuilds(userId, open && source === 'builds');
  // Cada build com a entrada da Pokédex da espécie (para o sprite e para saber se a espécie já está no time).
  const buildEntries = useMemo(() => {
    if (source !== 'builds' || builds.rows.length === 0) return [];
    const pool = [...entryByName.values()];
    return builds.rows.map((row) => ({ row, entry: entryForBuild(pool, setFromBuild(row.build).speciesSlug) }));
  }, [source, builds.rows, entryByName]);

  const pokemon = useMemo(() => {
    const names = source === 'favorites' ? collections.favorites : collections.history.map((visit) => visit.name);
    return names.map((name) => entryByName.get(name)).filter(Boolean);
  }, [source, collections.favorites, collections.history, entryByName]);

  let content;
  if (source === 'builds') {
    if (!userId) {
      content = <p className="text-sm text-umber">Entre na sua conta para usar suas builds salvas.</p>;
    } else if (builds.status === 'error') {
      content = <p className="text-sm text-vermilion-deep">Não foi possível carregar suas builds agora. Tente de novo em instantes.</p>;
    } else if (builds.status !== 'ready') {
      content = (
        <p className="flex items-center gap-2 text-sm text-umber">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Carregando...
        </p>
      );
    } else if (buildEntries.length === 0) {
      content = <p className="font-reading text-sm text-smeargle-textDim/80">{active.empty}</p>;
    } else {
      content = (
        <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
          {buildEntries.map(({ row, entry }) => {
            const taken = entry ? takenSpecies.has(speciesOf(entry)) : false;
            const species = row.build?.species ?? row.pokemon_name;
            const reason = !entry ? `${species} não está na Pokédex` : taken ? `${species} já está no time` : null;
            return (
              <li key={row.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => onPickBuild(row.build)}
                  disabled={disabled || Boolean(reason)}
                  title={reason ?? `Adicionar a build "${row.name}" (${species})`}
                  aria-label={reason ?? `Adicionar a build ${row.name}, de ${species}, ao time`}
                  className={`${BUTTON_CLASS} w-[5.5rem]`}
                >
                  {entry
                    ? <img src={thumbnailSpriteUrl(entry.id)} alt="" width={48} height={48} loading="lazy" decoding="async" className="h-12 w-12 object-contain" />
                    : <span className="h-12 w-12" aria-hidden="true" />}
                  <span className="w-full truncate text-center font-serif text-xs font-semibold text-smeargle-text">{row.name}</span>
                  <span className="w-full truncate text-center font-reading text-[11px] text-ink-soft">{species}</span>
                </button>
              </li>
            );
          })}
        </ul>
      );
    }
  } else if (collections.status === 'signed-out') {
    content = (
      <p className="text-sm text-umber">Entre na sua conta para usar seus favoritos e as fichas vistas.</p>
    );
  } else if (collections.status === 'loading') {
    content = (
      <p className="flex items-center gap-2 text-sm text-umber">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Carregando...
      </p>
    );
  } else if (collections.status === 'error') {
    content = <p className="text-sm text-vermilion-deep">Não foi possível carregar seus dados agora. Tente de novo em instantes.</p>;
  } else if (pokemon.length === 0) {
    content = <p className="font-reading text-sm text-smeargle-textDim/80">{active.empty}</p>;
  } else {
    content = (
      <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
        {pokemon.map((entry) => {
          const name = formatSlug(entry.name);
          const taken = takenSpecies.has(speciesOf(entry));
          return (
            <li key={entry.name} className="shrink-0">
              <button
                type="button"
                onClick={() => onPick(entry)}
                disabled={disabled || taken}
                title={taken ? `${name} já está no time` : `Adicionar ${name}`}
                aria-label={taken ? `${name} já está no time` : `Adicionar ${name} ao time`}
                className={`${BUTTON_CLASS} w-[4.5rem]`}
              >
                <img src={thumbnailSpriteUrl(entry.id)} alt="" width={48} height={48} loading="lazy" decoding="async" className="h-12 w-12 object-contain" />
                <span className="w-full truncate text-center font-serif text-xs font-semibold text-smeargle-text">{name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <section className="paper-card p-3 sm:p-4" aria-label="Adicionar dos favoritos, dos vistos recentemente ou das builds salvas">
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
      >
        <span className="font-hand text-xl leading-none text-umber">{onPickBuild ? 'Favoritos, vistos e builds' : 'Favoritos e vistos'}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-umber transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
      <div id={panelId} className="mt-2.5">
      <div role="tablist" className="mb-2.5 flex flex-wrap gap-1 border-b-[1.5px] border-ink/70">
        {sources.map(({ key, label, icon: Icon }) => {
          const selected = key === source;
          const count = key === 'favorites' ? collections.favorites.length
            : key === 'history' ? collections.history.length
              : builds.rows.length;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setSource(key)}
              className={`relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-sm px-3 font-reading text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt ${
                selected ? 'font-semibold text-ink' : 'text-ink-soft hover:text-ink'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
              {count > 0 && (
                <span className="font-mono text-xs tabular-nums text-ink-soft">{count}</span>
              )}
              <BrushUnderline color="var(--accent)" active={selected} className="inset-x-2 -bottom-0.5 h-[5px] w-[calc(100%-1rem)]" />
            </button>
          );
        })}
      </div>
      {content}
      </div>
      )}
    </section>
  );
}

export default memo(CollectionPicks);

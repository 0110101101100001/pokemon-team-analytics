import { memo, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { SourcePanel } from './SourcePanel';
import { thumbnailSpriteUrl } from '../../services/api';
import { useSavedBuilds } from '../../hooks/useSavedBuilds';
import { entryForBuild, setFromBuild } from '../../utils/builds';

const NOTE = 'font-reading text-sm text-muted';
const LINK = 'cursor-pointer font-semibold text-ink-soft underline underline-offset-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';

/**
 * Puxa uma das suas builds salvas para este lado: o Pokémon entra com o set da build (item, habilidade, natureza, EVs,
 * IVs, Tera e golpes). As builds só são buscadas quando o painel abre.
 */
function SavedBuildPicker({ pool, userId, onLoad, onLogin }) {
  const [opened, setOpened] = useState(false);
  const builds = useSavedBuilds(userId, opened);
  const items = useMemo(
    () => builds.rows.map((row) => ({ row, entry: entryForBuild(pool, setFromBuild(row.build).speciesSlug) })),
    [builds.rows, pool],
  );

  let content;
  if (!userId) {
    content = (
      <p className={NOTE}>
        <button type="button" onClick={onLogin} className={LINK}>Entre na sua conta</button>
        {' '}para abrir as builds que você salvou.
      </p>
    );
  } else if (builds.status === 'error') {
    content = <p className={NOTE}>Não foi possível carregar suas builds agora. Feche e abra de novo para tentar.</p>;
  } else if (builds.status !== 'ready') {
    content = (
      <p className={`${NOTE} flex items-center gap-2`}>
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Carregando...
      </p>
    );
  } else if (items.length === 0) {
    content = <p className={NOTE}>Você ainda não tem builds salvas. Use “Salvar build” abaixo de um Pokémon montado.</p>;
  } else {
    content = (
      <ul className="flex max-h-56 flex-col gap-1 overflow-y-auto" aria-label="Suas builds">
        {items.map(({ row, entry }) => {
          const species = row.build?.species ?? row.pokemon_name;
          return (
            <li key={row.id}>
              <button
                type="button"
                onClick={() => onLoad(row.build)}
                disabled={!entry}
                title={entry ? `Abrir a build "${row.name}" (${species})` : `${species} não está na Pokédex`}
                className="flex w-full cursor-pointer items-center gap-2 rounded-sm border border-muted/25 bg-surface px-1.5 py-1 text-left transition-colors hover:border-muted/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt disabled:cursor-not-allowed disabled:opacity-50"
              >
                {entry
                  ? <img src={thumbnailSpriteUrl(entry.id)} alt="" width={32} height={32} loading="lazy" decoding="async" className="h-8 w-8 shrink-0 object-contain" />
                  : <span className="h-8 w-8 shrink-0" aria-hidden="true" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-reading text-sm font-semibold text-ink">{row.name}</span>
                  <span className="block truncate font-reading text-xs text-muted">
                    {species}{row.build?.item ? ` @ ${row.build.item}` : ''}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <SourcePanel title="Suas builds" onOpen={() => (opened ? builds.refetch() : setOpened(true))}>
      {content}
    </SourcePanel>
  );
}

export default memo(SavedBuildPicker);

import { memo, useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import BrushLoader from '../BrushLoader';
import EmptyState from '../EmptyState';
import { Loader2, PenLine, Trash2, TriangleAlert } from 'lucide-react';
import TeamSprites from '../team/TeamSprites';
import { refreshTeams, savedTeamsQuery } from '../../hooks/accountQueries';
import { queryClient } from '../../services/queryClient';
import { deleteSavedTeam } from '../../services/userData';

const DATE_FORMAT = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
const SMALL_BUTTON =
  'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-sm px-3 py-1.5 text-sm font-semibold transition-colors disabled:cursor-wait disabled:opacity-60';

const SavedTeam = memo(function SavedTeam({ team, onOpen, onDelete }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = useCallback(async () => {
    setDeleting(true);
    await onDelete(team.id);
    setDeleting(false);
    setConfirming(false);
  }, [onDelete, team.id]);

  return (
    <li className="rounded-sketch border border-line bg-surface px-3 py-2.5 shadow-card">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-base font-bold text-ink">{team.name}</p>
          <p className="text-xs text-muted">
            {team.pokemons.length} Pokémon · {team.ruleset === 'champions' && 'Champions · '}<time dateTime={team.created_at}>{DATE_FORMAT.format(new Date(team.created_at))}</time>
          </p>
        </div>
        <TeamSprites pokemons={team.pokemons.slice(0, 6)} />
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-end gap-1 border-t border-ink/15 pt-2">
        {confirming ? (
          <>
            <span className="mr-auto text-sm text-danger">Excluir “{team.name}”?</span>
            <button type="button" onClick={() => setConfirming(false)} disabled={deleting} className={`${SMALL_BUTTON} text-ink hover:bg-ink/10`}>
              Cancelar
            </button>
            <button type="button" onClick={handleDelete} disabled={deleting} className={`${SMALL_BUTTON} bg-danger text-surface hover:bg-danger/85`}>
              {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              Excluir
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => onOpen(team)} className={`${SMALL_BUTTON} text-accent-text hover:bg-accent/15`}>
              <PenLine className="h-4 w-4" aria-hidden="true" />
              Abrir e editar
            </button>
            <button
              type="button"
              onClick={() => setConfirming(true)}
              aria-label={`Excluir ${team.name}`}
              title="Excluir"
              className={`${SMALL_BUTTON} !px-2 text-muted hover:bg-ink/10 hover:text-ink`}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </li>
  );
});

/** Times salvos da conta, do mais recente para o mais antigo: abrir no Team Builder ou excluir. */
function SavedTeamsPanel({ userId, onOpenTeam, onCreateTeam }) {
  const { data: teams, isError, isPending } = useQuery(savedTeamsQuery(userId), queryClient);
  const [deleteFailed, setDeleteFailed] = useState(false);

  const handleDelete = useCallback(async (id) => {
    setDeleteFailed(false);
    try {
      await deleteSavedTeam(id);
      await refreshTeams(userId);
    } catch (error) {
      console.warn('Time não excluído:', error);
      setDeleteFailed(true);
    }
  }, [userId]);

  if (isPending) {
    return <BrushLoader label="Carregando..." className="py-10" />;
  }

  return (
    <div>
      {(deleteFailed || isError) && (
        <p role="alert" className="mb-3 flex items-start gap-2 rounded-sketch border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {deleteFailed ? 'Não foi possível excluir o time. Tente de novo.' : 'Não foi possível carregar seus times agora.'}
        </p>
      )}
      {teams?.length === 0 && <EmptyState copy="teams" className="py-10" action={{ onClick: onCreateTeam }} />}
      {teams?.length > 0 && (
        <ul className="space-y-2.5">
          {teams.map((team) => (
            <SavedTeam key={team.id} team={team} onOpen={onOpenTeam} onDelete={handleDelete} />
          ))}
        </ul>
      )}
    </div>
  );
}

export default memo(SavedTeamsPanel);

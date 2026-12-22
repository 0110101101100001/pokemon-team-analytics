import { useEffect, useRef, useState } from 'react';
import { BookmarkPlus, Check, ClipboardCopy, ExternalLink, Loader2 } from 'lucide-react';
import { useAppActions } from '../builds/appActions';
import { insertSavedTeam } from '../../services/userData';
import { refreshTeams } from '../../hooks/accountQueries';
import { describeSavedTeamError, toStoredTeam } from '../../utils/savedTeams';
import { championsTeamMembers, showdownPaste, tournamentTeamName } from '../../utils/championsTeam';

// Ações de um time de torneio, no fim dos detalhes dele: copiar o paste do Showdown, abrir no Team Builder, salvar no
// perfil e ver a lista no Limitless. Os botões não têm preenchimento, como o resto da página.

const FEEDBACK_MS = 2000;
const ICON = 'h-3.5 w-3.5 shrink-0';
export const ACTION = 'inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-sm border border-line px-2.5 font-reading text-xs text-ink transition-colors hover:border-ink-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';

/** "Copiar paste": copia o texto de `getText()` e mostra "Copiado" por 2 s. */
export function CopyPasteButton({ getText }) {
  const { notify } = useAppActions();
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(getText());
    } catch {
      notify('O navegador não deixou copiar.', { tone: 'error' });
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), FEEDBACK_MS);
  };

  return (
    <button type="button" onClick={copy} className={ACTION}>
      {copied ? <Check className={ICON} aria-hidden="true" /> : <ClipboardCopy className={ICON} aria-hidden="true" />}
      <span aria-live="polite">{copied ? 'Copiado' : 'Copiar paste'}</span>
    </button>
  );
}

function useSave(team, entryOf, formatId) {
  const { session, openLogin, notify } = useAppActions();
  const [state, setState] = useState('idle');
  const save = async () => {
    if (state !== 'idle') return;
    if (!session) {
      openLogin();
      return;
    }
    setState('saving');
    try {
      const members = await championsTeamMembers(team, entryOf, formatId);
      await insertSavedTeam(session.user.id, tournamentTeamName(team), toStoredTeam(members), { ruleset: 'champions', formatId });
      refreshTeams(session.user.id);
      setState('saved');
      notify('Time salvo no seu perfil');
    } catch (error) {
      setState('idle');
      notify(describeSavedTeamError(error), { tone: 'error' });
    }
  };
  return { state, save };
}

function useOpenInBuilder(team, entryOf, formatId, onOpenTeam) {
  const { notify } = useAppActions();
  const [opening, setOpening] = useState(false);
  const open = async () => {
    if (opening) return;
    setOpening(true);
    try {
      onOpenTeam(await championsTeamMembers(team, entryOf, formatId), formatId);
    } catch {
      setOpening(false);
      notify('Não foi possível montar o time agora.', { tone: 'error' });
    }
  };
  return { opening, open };
}

export default function TeamActions({ team, entryOf, formatId, onOpenTeam }) {
  const { state: saveState, save } = useSave(team, entryOf, formatId);
  const { opening, open } = useOpenInBuilder(team, entryOf, formatId, onOpenTeam);

  return (
    <div className="flex flex-wrap gap-1.5">
      <CopyPasteButton getText={() => showdownPaste(team)} />
      <button type="button" onClick={open} aria-busy={opening} className={ACTION}>
        {opening ? 'Abrindo...' : 'Abrir no Team Builder'}
      </button>
      {saveState === 'saved' ? (
        <span className="inline-flex h-8 items-center gap-1.5 px-1 font-reading text-xs text-ink-soft">
          <Check className={ICON} aria-hidden="true" /> Salvo no perfil
        </span>
      ) : (
        <button type="button" onClick={save} aria-busy={saveState === 'saving'} className={ACTION}>
          {saveState === 'saving'
            ? <Loader2 className={`${ICON} animate-spin`} aria-hidden="true" />
            : <BookmarkPlus className={ICON} aria-hidden="true" />}
          {saveState === 'saving' ? 'Salvando...' : 'Salvar no perfil'}
        </button>
      )}
      <a href={team.source_url} target="_blank" rel="noreferrer" className={ACTION}>
        Ver no Limitless <ExternalLink className={ICON} aria-hidden="true" />
        <span className="sr-only">(abre em nova aba)</span>
      </a>
    </div>
  );
}

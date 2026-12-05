import { memo, useEffect, useId, useRef, useState } from 'react';
import { Download, Loader2, Trash2, TriangleAlert } from 'lucide-react';
import { ErrorNote, PanelSection, SuccessNote } from './settingsUi';
import { deleteOwnAccount, exportUserData } from '../../services/userSettings';
import { buildExport, exportFileName } from '../../utils/dataExport';

function download(name, content) {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  // O navegador já começou o download; a URL pode ser liberada no próximo ciclo.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

const CONFIRM_WORD = 'EXCLUIR';
const DANGER_BUTTON =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-sm border-[1.5px] border-danger px-4 font-reading text-[15px] font-semibold text-danger transition-colors hover:bg-danger/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-danger focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

/**
 * Zona de perigo: excluir a conta. O botão abre a confirmação no lugar (o que se perde, a sugestão de exportar antes e
 * a palavra EXCLUIR digitada); só então a conta é apagada no banco e a sessão sai (`onDeleted`).
 */
function DeleteAccount({ onDeleted }) {
  const inputId = useId();
  const hintId = useId();
  const inputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [state, setState] = useState({ busy: false, error: null });
  const confirmed = typed.trim().toUpperCase() === CONFIRM_WORD;

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const cancel = () => {
    setOpen(false);
    setTyped('');
    setState({ busy: false, error: null });
  };

  const remove = async (event) => {
    event.preventDefault();
    if (!confirmed || state.busy) return;
    setState({ busy: true, error: null });
    try {
      await deleteOwnAccount();
    } catch (error) {
      console.warn('Conta não excluída:', error);
      setState({ busy: false, error: 'Não foi possível excluir a conta agora. Nada foi apagado; tente de novo.' });
      return;
    }
    // A conta já foi apagada: uma falha ao sair daqui não pode virar "nada foi apagado".
    try {
      await onDeleted?.();
    } catch (error) {
      console.warn('Conta excluída, mas a sessão não foi encerrada:', error);
      window.location.reload();
    }
  };

  return (
    <section aria-labelledby={`${inputId}-titulo`} className="mt-6 rounded-sm border-[1.5px] border-danger/60 p-4">
      <h3 id={`${inputId}-titulo`} className="flex items-center gap-2 font-serif text-lg font-bold text-danger">
        <TriangleAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
        Zona de perigo
      </h3>
      <p className="mt-0.5 text-sm text-ink-soft">Ações que não podem ser desfeitas.</p>

      <div className="mt-4 flex flex-col gap-3 border-t border-danger/25 pt-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="font-semibold text-ink">Excluir conta</p>
          <p className="mt-0.5 text-sm text-ink-soft">
            Apaga a conta e tudo o que ela guarda: perfil, preferências, times, builds, favoritos e histórico.
          </p>
        </div>
        {!open && (
          <button type="button" onClick={() => setOpen(true)} className={`${DANGER_BUTTON} w-full shrink-0 sm:w-auto`}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Excluir conta
          </button>
        )}
      </div>

      {open && (
        <form onSubmit={remove} className="mt-4">
          <ErrorNote>{state.error}</ErrorNote>
          <p className="text-sm text-ink">
            Isso não tem volta: a conta some na hora e o e-mail fica livre para uma conta nova. Se quiser guardar seus
            times e builds, baixe seus dados antes.
          </p>
          <label htmlFor={inputId} className="mt-3 block text-sm font-semibold text-ink">
            Digite <span className="font-mono">{CONFIRM_WORD}</span> para confirmar
          </label>
          <input
            ref={inputRef}
            id={inputId}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-describedby={hintId}
            disabled={state.busy}
            className="paper-field mt-1.5 h-11 sm:max-w-xs"
          />
          <p id={hintId} className="sr-only">O botão de excluir só funciona depois da palavra digitada.</p>
          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={cancel} disabled={state.busy} className="btn-outline">Cancelar</button>
            <button type="submit" disabled={!confirmed || state.busy} className={`${DANGER_BUTTON} bg-danger/10`}>
              {state.busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Trash2 className="h-4 w-4" aria-hidden="true" />}
              Excluir conta para sempre
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

/** "Exportar meus dados": um JSON com perfil, configurações, times, builds, favoritos e histórico; e a Zona de perigo. */
function DataPanel({ userId, email, onAccountDeleted }) {
  const [state, setState] = useState({ busy: false, error: null, success: null });

  const exportData = async () => {
    setState({ busy: true, error: null, success: null });
    try {
      const data = await exportUserData(userId);
      download(exportFileName(), JSON.stringify(buildExport({ email, userId, data }), null, 2));
      setState({ busy: false, error: null, success: 'Arquivo gerado. Confira a pasta de downloads.' });
    } catch (error) {
      console.warn('Exportação falhou:', error);
      setState({ busy: false, error: 'Não foi possível exportar agora. Tente de novo.', success: null });
    }
  };

  return (
    <div>
      <PanelSection
        title="Exportar meus dados"
        description="Um arquivo JSON com tudo o que a sua conta guarda aqui: perfil, preferências, times, builds, favoritos e histórico."
      >
        <ErrorNote>{state.error}</ErrorNote>
        <SuccessNote>{state.success}</SuccessNote>
        <button type="button" onClick={exportData} disabled={state.busy} className="btn-action">
          {state.busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
          Baixar meus dados
        </button>
        <p className="mt-3 text-xs text-umber">
          O arquivo é gerado no seu navegador, com a sua sessão; nada passa por outro servidor.
        </p>
      </PanelSection>
      <DeleteAccount onDeleted={onAccountDeleted} />
    </div>
  );
}

export default memo(DataPanel);

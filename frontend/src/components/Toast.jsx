import { memo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Check, GitCommitHorizontal, Info, X } from 'lucide-react';
import { BenchIcon, ChestIcon } from './BirthdayIcons';

const DURATION_MS = 3200;

// Avisos do tema de aniversário (theme/birthday.js): o ícone da referência no lugar do ✓ ou do i.
const CommitIcon = ({ className }) => <GitCommitHorizontal className={className} aria-hidden="true" />;
const FLAVOR_ICONS = { bench: BenchIcon, chest: ChestIcon, commit: CommitIcon };

/**
 * Aviso rápido no pé da tela, por cima até da ficha: confirma uma ação (entrou no time, foi para a comparação)
 * e pode oferecer o passo seguinte (`action`: { label, onClick } ou { label, href }). Some sozinho, menos com
 * `persistent`, que espera a pessoa agir ou fechar.
 * `toast`: { id, message, tone: 'success' | 'info', action, flavor, persistent } ou null. `flavor` (bench, chest, commit): o aviso
 * de uma referência do tema de aniversário, com o ícone dela.
 */
function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast || toast.persistent) return undefined;
    const timer = setTimeout(onDismiss, DURATION_MS);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  const FlavorIcon = FLAVOR_ICONS[toast?.flavor];
  const Icon = toast?.tone === 'info' ? Info : Check;
  const { action } = toast ?? {};
  const runAction = () => {
    action.onClick?.();
    onDismiss();
  };

  return createPortal(
    <div role="status" aria-live="polite" data-over-modal className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[90] flex justify-center px-4 sm:bottom-24">
      {toast && (
        <div
          key={toast.id}
          data-flavor={toast.flavor}
          className="pointer-events-auto flex max-w-md items-center gap-2.5 rounded-sm border-[1.5px] border-ink bg-surface py-2 pl-3 pr-1.5 font-reading text-sm text-ink shadow-hard animate-bubble-pop motion-reduce:animate-none"
        >
          {FlavorIcon
            ? <FlavorIcon className="h-4 w-4 shrink-0 text-ink" />
            : <Icon className={`h-4 w-4 shrink-0 ${toast.tone === 'info' ? 'text-muted' : 'text-accent-text'}`} aria-hidden="true" />}
          <span className="min-w-0">{toast.message}</span>
          {action && (action.href ? (
            <a href={action.href} onClick={onDismiss} className="shrink-0 rounded-sm px-2 py-1 font-semibold text-accent-text underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt">
              {action.label}
            </a>
          ) : (
            <button type="button" onClick={runAction} className="shrink-0 cursor-pointer rounded-sm px-2 py-1 font-semibold text-accent-text underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt">
              {action.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Fechar aviso"
            className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink-soft transition-colors hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
}

export default memo(Toast);

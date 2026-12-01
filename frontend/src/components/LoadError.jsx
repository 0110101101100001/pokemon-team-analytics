import EmptyState from './EmptyState';

/**
 * Falha ao carregar uma lista inteira da página: o estado de erro (copy/states.js → networkError) e, se houver
 * `onRetry`, o botão "Tentar de novo". O mesmo bloco em todas as abas (Itens, Liga...), no lugar do que não chegou.
 */
export default function LoadError({ onRetry, className = 'py-16' }) {
  return <EmptyState copy="networkError" role="alert" className={className} action={onRetry ? { onClick: onRetry } : undefined} />;
}

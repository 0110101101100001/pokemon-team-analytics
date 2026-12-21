const REDUCE_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Movimento reduzido agora: "Reduzir animações" da conta (classe reduce-motion no <html>, posta pelas preferências)
 * ou a preferência do sistema. Para ler na hora de agir (rolar, animar); em componentes, use useReducedMotion.
 */
export function prefersReducedMotion() {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('reduce-motion')) return true;
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.(REDUCE_QUERY).matches);
}

/** Comportamento de rolagem que respeita o movimento reduzido. */
export const scrollBehavior = () => (prefersReducedMotion() ? 'auto' : 'smooth');

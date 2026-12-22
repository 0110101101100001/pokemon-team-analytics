// Desenho comum às tabelas de golpes (TMs em Itens e a aba Golpes).

export { DAMAGE_CLASS_LABELS } from '../../i18n/labels';
// O cabeçalho gruda sob o header do site (index.css, .sticky-head) enquanto a página rola.
export const HEAD = 'sticky-head-cell px-3 pb-1.5 pt-3 font-hand text-lg font-semibold leading-none text-muted';
export const CELL = 'px-3 py-1.5';
export const ROW = 'border-b border-ink-soft/10 transition-colors last:border-0 hover:bg-accent/10';
// Sublinhado pontilhado sempre à vista, para mostrar que o nome abre os detalhes; no hover vira contínuo.
export const MOVE_NAME_BUTTON =
  'cursor-pointer rounded-md text-left font-semibold underline decoration-dotted decoration-1 decoration-ink/45 underline-offset-4 transition-colors hover:text-accent-text hover:decoration-solid hover:decoration-current focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';

// Linha inteira clicável: o clique em qualquer ponto dela abre os detalhes, como o nome. O nome segue sendo o botão
// (teclado e leitor de tela); cliques em outros botões ou links da linha e o fim de uma seleção de texto não contam.
export const CLICKABLE_ROW = 'cursor-pointer';
// O nome dentro de uma linha clicável: texto comum, sem cara de link (a linha toda já abre). Segue como botão só para
// o teclado e o leitor de tela, com o anel no foco.
export const ROW_NAME_BUTTON =
  'cursor-pointer rounded-md text-left font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';
export function rowClick(open) {
  return (event) => {
    if (event.target.closest('button, a, input, select, label')) return;
    if (window.getSelection?.().toString()) return;
    open();
  };
}

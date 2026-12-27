const SIBLINGS = '> :not([hidden]) ~ :not([hidden])';
const NOT_FIRST = '> :not(:first-child):not([hidden])';

/**
 * Troca o seletor dos `space-*` e `divide-*` do Tailwind 3 ("todo irmão depois do primeiro") por `:not(:first-child)`:
 * mesmo efeito e mesma especificidade. Com o `~` e um alvo universal, o Chrome recalcula o estilo de todos os irmãos
 * seguintes, com tudo dentro, quando um elemento sai: na grade virtualizada, todos os cards a cada linha que sai.
 */
export default function firstChildSpacing() {
  return {
    postcssPlugin: 'first-child-spacing',
    OnceExit(root) {
      root.walkRules((rule) => {
        if (rule.selector.includes(SIBLINGS)) rule.selector = rule.selector.replaceAll(SIBLINGS, NOT_FIRST);
      });
    },
  };
}
firstChildSpacing.postcss = true;

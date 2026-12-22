import { ChevronDown, Users } from 'lucide-react';
import MoveLearners from './MoveLearners';
import { moveName } from '../../utils/moveNames';

/**
 * Botão de uma linha de golpe ou habilidade: abre e fecha, logo abaixo, a lista de quem aprende. A coluna já se chama
 * "Pokémon", então o botão mostra só o ícone ou, com `count`, quantos são.
 */
export function LearnersToggle({ move, open, panelId, onToggle, count, label = `Pokémon que aprendem ${moveName(move)}` }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={open ? panelId : undefined}
      aria-label={label}
      className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-sm border-[1.5px] px-2 font-reading text-[13px] font-semibold leading-none text-ink-soft transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt sm:px-2.5 ${
        open ? 'border-ink bg-surface-2 text-ink' : 'border-transparent hover:border-ink/40 hover:text-ink'
      }`}
    >
      <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {count != null && <span className="min-w-[3ch] text-right font-reading tabular-nums">{count}</span>}
      <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
    </button>
  );
}

/** A linha que abre sob o golpe, ocupando a largura da tabela, com a lista de quem aprende. */
export function LearnersRow({ columns, ...learnersProps }) {
  return (
    <tr className="border-b border-ink-soft/10 bg-surface-2/35">
      <td colSpan={columns} className="px-3">
        <MoveLearners {...learnersProps} />
      </td>
    </tr>
  );
}

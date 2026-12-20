import { useEffect, useMemo, useRef, useState } from 'react';
import BrushLoader from '../BrushLoader';
import { baseStatsOf, loadBattleData } from '../../utils/battleData';
import { speedRows } from '../../utils/champions';
import { MEGAS } from '../../utils/megas';
import { createTextMatcher } from '../../utils/textMatch';
import { EmptyState, NUM, SEARCH, SourceLine, Sprite } from './championsUi';

// Larguras fixas nas colunas de número: no celular as seis cabem em 390px, sem rolar para o lado; o nome quebra no hífen
// (cortado, "Garchomp-Mega" e "Garchomp-Mega-Z" ficariam iguais).
const COLUMNS = [
  { key: 'base', label: 'Base', className: 'hidden w-16 sm:table-cell' },
  { key: 'neutral', label: 'Neutra', className: 'w-11 sm:w-20' },
  { key: 'positive', label: 'Positiva', className: 'w-[3.25rem] sm:w-20' },
  { key: 'scarf', label: 'Scarf', className: 'w-10 sm:w-20' },
  { key: 'tailwind', label: 'Tailwind', className: 'w-14 sm:w-20' },
  { key: 'trickRoom', label: 'Trick Room', className: 'w-11 sm:w-24' },
];
const CELL = 'px-1 sm:px-3';

/** Rola só a tabela (não a página) até a linha, deixando-a no meio. */
function scrollToRow(container, row) {
  const box = container.getBoundingClientRect();
  const target = row.getBoundingClientRect();
  container.scrollTop += target.top - box.top - (container.clientHeight - target.height) / 2;
}

/**
 * Aba Velocidade: o roster inteiro no nível 50, da mais rápida para a mais lenta, com os 20 mais usados em destaque
 * e uma busca que rola a tabela até o Pokémon. Clicar abre a ficha.
 */
export default function SpeedTab({ roster, entryOf, top, onOpen }) {
  const [battle, setBattle] = useState({ status: 'loading', data: null });
  const [term, setTerm] = useState('');
  const containerRef = useRef(null);
  const rowRefs = useRef(new Map());

  useEffect(() => {
    let active = true;
    loadBattleData()
      .then((data) => { if (active) setBattle({ status: 'ready', data }); })
      .catch(() => { if (active) setBattle({ status: 'error', data: null }); });
    return () => { active = false; };
  }, []);

  const rows = useMemo(() => (battle.data
    ? speedRows({ roster, entryOf, baseSpeedOf: (id) => baseStatsOf(battle.data, id)?.spe ?? null, megas: MEGAS, top })
    : []), [battle.data, roster, entryOf, top]);

  const found = useMemo(() => {
    if (!term.trim()) return null;
    const matches = createTextMatcher(term);
    return rows.find((row) => matches(row.name))?.name ?? null;
  }, [term, rows]);

  useEffect(() => {
    const row = found && rowRefs.current.get(found);
    if (row && containerRef.current) scrollToRow(containerRef.current, row);
  }, [found]);

  if (battle.status === 'loading') return <BrushLoader label="Calculando as velocidades..." className="py-12" />;
  if (battle.status === 'error') return <EmptyState>Não foi possível calcular as velocidades agora.</EmptyState>;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <input
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Achar Pokémon na tabela"
          aria-label="Achar Pokémon na tabela de velocidade"
          className={`${SEARCH} sm:w-64`}
        />
        {term.trim() && !found && <p className="font-reading text-xs text-muted">Nenhum Pokémon liberado com esse nome.</p>}
      </div>
      <div ref={containerRef} className="max-h-[70vh] overflow-y-auto rounded-sm border border-line">
        <table className="w-full table-fixed font-reading text-sm">
          <thead className="sticky top-0 z-10 bg-surface shadow-[inset_0_-1px_0_var(--border)]">
            <tr className="text-xs text-ink-soft">
              <th scope="col" className={`${CELL} py-2 text-left font-semibold`}>Pokémon</th>
              {COLUMNS.map((column) => (
                <th key={column.key} scope="col" className={`${CELL} py-2 text-right font-semibold leading-tight ${column.className}`}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.name}
                ref={(node) => { if (node) rowRefs.current.set(row.name, node); else rowRefs.current.delete(row.name); }}
                onClick={() => onOpen(row.name)}
                className={`cursor-pointer border-b border-line last:border-b-0 ${row.top ? 'bg-accent/[0.08]' : ''} ${
                  found === row.name ? 'outline outline-2 -outline-offset-2 outline-accent' : 'hover:bg-ink/[0.04]'
                }`}
              >
                <td className={`${CELL} py-1`}>
                  <span className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                    <Sprite entry={row.entry} size="h-7 w-7 sm:h-8 sm:w-8" />
                    <span className="min-w-0">
                      <span className="block break-words text-xs leading-tight text-ink sm:text-sm">{row.name}</span>
                      <span className={`${NUM} block text-xs text-muted sm:hidden`}>base {row.base}</span>
                    </span>
                  </span>
                </td>
                {COLUMNS.map((column) => (
                  <td
                    key={column.key}
                    className={`${NUM} ${CELL} py-1 text-right text-xs sm:text-sm ${column.key === 'base' ? 'text-ink-soft' : 'text-ink'} ${column.className}`}
                  >
                    {row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SourceLine>
        Velocidade no nível 50, com IV 31. Neutra: 32 pontos em Velocidade e natureza neutra. Positiva: 32 pontos e
        natureza que aumenta a Velocidade. Scarf: a positiva × 1,5. Tailwind: a positiva × 2. Trick Room: nenhum ponto e
        natureza que diminui a Velocidade.{top.size > 0 && ` Com fundo marcado, os ${top.size} mais usados.`}
      </SourceLine>
    </div>
  );
}

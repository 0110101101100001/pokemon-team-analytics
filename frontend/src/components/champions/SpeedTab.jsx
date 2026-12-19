import { useEffect, useRef, useState } from 'react';
import { createTextMatcher } from '../../utils/textMatch';
import { EmptyState, NUM, SEARCH, Sprite } from './championsUi';

const COLUMNS = [
  { key: 'base', label: 'Base' },
  { key: 'neutral', label: 'Neutra' },
  { key: 'positive', label: 'Positiva' },
  { key: 'scarf', label: 'Scarf' },
  { key: 'tailwind', label: 'Tailwind' },
  { key: 'trickRoom', label: 'Trick Room' },
];

/** Aba Velocidade: a tabela do roster, da mais rápida para a mais lenta, com busca que rola até o Pokémon. */
export default function SpeedTab({ rows, onOpen }) {
  const [term, setTerm] = useState('');
  const [found, setFound] = useState(null);
  const rowRefs = useRef(new Map());

  useEffect(() => {
    if (!term.trim()) {
      setFound(null);
      return;
    }
    const matches = createTextMatcher(term);
    const match = rows.find((row) => matches(row.name));
    setFound(match?.name ?? null);
    if (match) rowRefs.current.get(match.name)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [term, rows]);

  if (!rows.length) return <EmptyState>Sem roster importado para este formato.</EmptyState>;

  return (
    <div className="space-y-3">
      <input
        type="search"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        placeholder="Achar Pokémon na tabela"
        aria-label="Achar Pokémon na tabela de velocidade"
        className={`${SEARCH} sm:w-64`}
      />
      {term.trim() && !found && <p className="font-reading text-xs text-muted">Nenhum Pokémon do roster com esse nome.</p>}
      <div className="max-h-[70vh] overflow-auto rounded-sm border border-line">
        <table className="w-full font-reading text-sm">
          <thead className="sticky top-0 bg-surface">
            <tr className="border-b border-line text-xs text-ink-soft">
              <th scope="col" className="px-3 py-2 text-left font-semibold">Pokémon</th>
              {COLUMNS.map((column) => (
                <th key={column.key} scope="col" className="whitespace-nowrap px-3 py-2 text-right font-semibold">{column.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.name}
                ref={(node) => { if (node) rowRefs.current.set(row.name, node); else rowRefs.current.delete(row.name); }}
                onClick={() => onOpen(row.name)}
                className={`cursor-pointer border-b border-line last:border-b-0 ${row.top ? 'bg-ink/[0.05]' : ''} ${
                  found === row.name ? 'outline outline-1 -outline-offset-1 outline-accent' : 'hover:bg-ink/[0.03]'
                }`}
              >
                <td className="px-3 py-1">
                  <span className="flex min-w-0 items-center gap-2">
                    <Sprite entry={row.entry} />
                    <span className="truncate text-ink">{row.name}</span>
                  </span>
                </td>
                {COLUMNS.map((column) => (
                  <td key={column.key} className={`${NUM} px-3 py-1 text-right ${column.key === 'base' ? 'text-ink-soft' : 'text-ink'}`}>
                    {row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

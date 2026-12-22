import { memo, useMemo } from 'react';
import { BookOpen, Shield, Swords } from 'lucide-react';
import { defensiveProfile, offensiveProfile } from '../../data/typeChart';
import { useTypeNames } from '../../i18n/typeLanguage';
import TypeIcon from './TypeIcon';
import TypeSelect from './TypeSelect';

const CHIP = 'type-chip gap-1 cursor-pointer !text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt focus-visible:ring-offset-1';

/** Chips clicáveis de tipo: clicar troca o tipo escolhido. */
function TypeChips({ types, onSelect }) {
  const { typeLabel } = useTypeNames();
  if (types.length === 0) return <p className="font-reading text-sm text-ink-soft">Nenhum</p>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {types.map((type) => (
        <li key={type}>
          <button type="button" onClick={() => onSelect(type)} data-type={type} className={CHIP} aria-label={`Ver ${typeLabel(type)}`}>
            <TypeIcon type={type} className="h-3.5 w-3.5 shrink-0" />
            {typeLabel(type)}
          </button>
        </li>
      ))}
    </ul>
  );
}

function Group({ label, multiplier, types, onSelect }) {
  return (
    <div className="space-y-1.5">
      <p className="flex items-baseline gap-2 font-reading text-sm font-semibold text-ink">
        {label}
        <span className="font-reading tabular-nums text-xs font-bold text-muted">{multiplier}</span>
      </p>
      <TypeChips types={types} onSelect={onSelect} />
    </div>
  );
}

/**
 * Resumo de um tipo: no ataque, quem ele acerta bem, mal ou não afeta; na defesa, de quem leva 2×, o que resiste
 * e a que é imune. Sem tipo escolhido, um select (a matriz ao lado também escolhe). "Ver Pokémon desse tipo" abre a Pokédex filtrada.
 */
function TypePanel({ type, onSelect, onShowPokemon }) {
  const { typeLabel } = useTypeNames();
  const offense = useMemo(() => (type ? offensiveProfile(type) : null), [type]);
  const defense = useMemo(() => (type ? defensiveProfile([type]) : null), [type]);

  return (
    <section aria-labelledby="tipos-resumo" className="paper-card space-y-4 p-4 sm:p-5">
      <h2 id="tipos-resumo" className="section-title !mb-0">
        {type ? <>Resumo do tipo <span className="type-chip gap-1 !text-xs" data-type={type}><TypeIcon type={type} className="h-3.5 w-3.5 shrink-0" />{typeLabel(type)}</span></> : 'Resumo de um tipo'}
      </h2>

      {!type ? (
        <TypeSelect label="Tipo" value="" onChange={(value) => value && onSelect(value)} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                No ataque
              </p>
              <Group label="Super efetivo contra" multiplier="2×" types={offense.superEffective} onSelect={onSelect} />
              <Group label="Pouco efetivo contra" multiplier="½×" types={offense.notVery} onSelect={onSelect} />
              <Group label="Sem efeito em" multiplier="0×" types={offense.noEffect} onSelect={onSelect} />
            </div>
            <div className="space-y-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                Na defesa
              </p>
              <Group label="Fraco contra" multiplier="2×" types={defense.x2} onSelect={onSelect} />
              <Group label="Resistente a" multiplier="½×" types={defense.x05} onSelect={onSelect} />
              <Group label="Imune a" multiplier="0×" types={defense.x0} onSelect={onSelect} />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <button type="button" onClick={() => onSelect(null)} className="btn-outline !min-h-9 !px-3 !py-1 !text-xs">
              Escolher outro tipo
            </button>
            <button type="button" onClick={() => onShowPokemon(type)} className="btn-action !h-9 font-serif">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Ver Pokémon desse tipo
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export default memo(TypePanel);

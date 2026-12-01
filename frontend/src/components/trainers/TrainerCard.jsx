import { memo } from 'react';
import PokemonTypeBadge, { TYPE_INK } from '../PokemonTypeBadge';
import TrainerSprite from './TrainerSprite';
import { MIXED_TYPE, roleLabel } from '../../utils/trainers';

const MIXED_INK = '#8A704A';

export const blotColor = (type) =>
  `color-mix(in srgb, ${TYPE_INK[type]?.border ?? MIXED_INK} 30%, var(--surface))`;

export function SpecialtyStamp({ type }) {
  if (type !== MIXED_TYPE) return <PokemonTypeBadge type={type} />;
  return <span className="type-stamp text-ink-soft">Vários tipos</span>;
}

const generationsLabel = (generations) => {
  const [first, last] = [generations[0], generations.at(-1)];
  return first === last ? `Gen ${first}` : `Gen ${first}–${last}`;
};

// Nível médio do treinador: o das batalhas, de 11 a 70 quando varia (um número só não diz nada sobre o Avery).
function levelLabel(battles) {
  const levels = battles.map((battle) => battle.avgLevel).filter((level) => level != null).map(Math.round);
  if (!levels.length) return null;
  const [low, high] = [Math.min(...levels), Math.max(...levels)];
  return low === high ? `Nv. médio ${low}` : `Nv. médio ${low}–${high}`;
}

/**
 * Card de um treinador na grade, com a mesma estrutura em todos: gerações, retrato na mancha, nome (uma linha),
 * papel · região (uma linha), "N batalhas · Nv. médio" e o selo da especialidade. Textos longos param em reticências
 * com o texto inteiro no title; os cards da mesma linha têm a mesma altura (a grade estica, o rodapé desce).
 */
function TrainerCard({ trainer, entryByName, onOpen }) {
  const { battleCount } = trainer;
  const roleLine = [...trainer.roles.map(roleLabel), ...trainer.regions].join(' · ');
  const meta = [`${battleCount} batalha${battleCount !== 1 ? 's' : ''}`, levelLabel(trainer.battles)].filter(Boolean).join(' · ');
  return (
    <li className="print-card flex min-w-0 select-none flex-col p-3 sm:p-4">
      <button
        type="button"
        onClick={() => onOpen(trainer.slug)}
        aria-label={`Abrir a ficha de ${trainer.name}`}
        // O foco por teclado aparece como contorno do card inteiro (.print-card:has(> button:focus-visible), index.css).
        className="absolute inset-0 z-10 cursor-pointer rounded-md focus:outline-none"
      />

      <span className="font-mono text-xs font-bold tracking-wider text-ink tabular-nums">
        {generationsLabel(trainer.generations)}
      </span>

      <div className="relative isolate my-2 flex h-[104px] items-center justify-center">
        <span aria-hidden="true" className="print-blot absolute -z-10 h-[88%] aspect-[1.1]" style={{ backgroundColor: blotColor(trainer.type) }} />
        <TrainerSprite trainer={trainer} entryByName={entryByName} />
      </div>

      <h3 className="truncate text-center font-serif text-lg font-bold leading-snug text-ink sm:text-xl" title={trainer.name}>{trainer.name}</h3>
      <p className="mt-0.5 truncate text-center font-reading text-sm text-ink-soft" title={roleLine}>{roleLine}</p>

      <div className="mt-auto space-y-2 pt-3">
        <p className="truncate text-center font-mono text-[11px] font-bold tabular-nums text-ink-soft" title={meta}>{meta}</p>
        <div className="flex min-h-6 justify-center">
          <SpecialtyStamp type={trainer.type} />
        </div>
      </div>
    </li>
  );
}

export default memo(TrainerCard);

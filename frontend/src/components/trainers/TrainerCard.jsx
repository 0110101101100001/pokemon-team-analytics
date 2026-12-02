import { memo } from 'react';
import PokemonTypeBadge, { TYPE_INK } from '../PokemonTypeBadge';
import TrainerSprite from './TrainerSprite';
import { MIXED_TYPE, roleLabel } from '../../utils/trainers';
import { blobStyleForSlug } from '../../utils/blob';

const MIXED_INK = '#8A704A';

/** A mesma mancha dos cards da Pokédex (.blob), na tinta da especialidade do treinador. */
export const trainerBlobStyle = (trainer) => blobStyleForSlug(trainer.slug, TYPE_INK[trainer.type]?.border ?? MIXED_INK);

export function SpecialtyStamp({ type }) {
  if (type !== MIXED_TYPE) return <PokemonTypeBadge type={type} />;
  return <span className="type-stamp text-ink-soft">Vários tipos</span>;
}

// Nível médio do treinador: o das batalhas, de 11 a 70 quando varia (um número só não diz nada sobre o Avery).
function levelLabel(battles) {
  const levels = battles.map((battle) => battle.avgLevel).filter((level) => level != null).map(Math.round);
  if (!levels.length) return null;
  const [low, high] = [Math.min(...levels), Math.max(...levels)];
  return low === high ? `Nv. médio ${low}` : `Nv. médio ${low}–${high}`;
}

/**
 * Card de um treinador na grade, com a mesma estrutura em todos: retrato na mancha, nome (uma linha),
 * papel · região (até duas linhas), "N batalhas · Nv. médio" e o selo da especialidade. O nome longo para em
 * reticências com o texto inteiro no title; os cards da mesma linha têm a mesma altura (a grade estica, o rodapé desce).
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

      <div className="relative isolate mb-2 flex h-[104px] items-center justify-center">
        <span aria-hidden="true" className="blob absolute -z-10 h-[88%] aspect-[1.1]" style={trainerBlobStyle(trainer)} />
        <TrainerSprite trainer={trainer} entryByName={entryByName} />
      </div>

      <h3 className="truncate text-center font-serif text-lg font-bold leading-snug text-ink sm:text-xl" title={trainer.name}>{trainer.name}</h3>
      <p className="mt-0.5 line-clamp-2 text-center font-reading text-sm text-ink-soft" title={roleLine}>{roleLine}</p>

      <div className="mt-auto space-y-2 pt-3">
        <p className="text-center font-mono text-xs font-bold tabular-nums text-ink-soft" title={meta}>{meta}</p>
        <div className="flex min-h-6 justify-center">
          <SpecialtyStamp type={trainer.type} />
        </div>
      </div>
    </li>
  );
}

export default memo(TrainerCard);

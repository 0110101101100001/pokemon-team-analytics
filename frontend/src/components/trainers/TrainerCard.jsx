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

// Nível do treinador: a média do time em cada batalha; quando varia, a faixa entre a menor e a maior (Nv. 11–70), porque
// um número só não diz nada sobre o Avery.
function levelLabel(battles) {
  const levels = battles.map((battle) => battle.avgLevel).filter((level) => level != null).map(Math.round);
  if (!levels.length) return null;
  const [low, high] = [Math.min(...levels), Math.max(...levels)];
  return low === high ? `Nv. médio ${low}` : `Nv. ${low}–${high}`;
}

/**
 * Card de um treinador na grade, com a mesma estrutura em todos: retrato na mancha, nome (uma linha),
 * papel · regiões (até duas linhas), "N batalhas · Nv." e o selo da especialidade. O nome longo para em
 * reticências com o texto inteiro no title; os cards da mesma linha têm a mesma altura (a grade estica, o rodapé desce).
 * `region`: a região do grupo em que o card está; ela já é o título do grupo, então só aparece no card quando o
 * treinador também está em outras.
 */
function TrainerCard({ trainer, region, entryByName, onOpen }) {
  const { battleCount } = trainer;
  const regions = trainer.regions.length === 1 && trainer.regions[0] === region ? [] : trainer.regions;
  const roleLine = [...trainer.roles.map(roleLabel), ...regions].join(' · ');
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

/**
 * Card vazio com as mesmas medidas do TrainerCard (sprite de 104px, nome, função, batalhas e selo), para a Liga
 * carregar sem a grade pular quando os dados chegam.
 */
export function TrainerCardSkeleton() {
  const bar = 'mx-auto rounded-sm bg-line/70';
  return (
    <li aria-hidden="true" className="print-card flex min-w-0 flex-col p-3 animate-pulse motion-reduce:animate-none sm:p-4">
      <div className="mb-2 flex h-[104px] items-center justify-center">
        <span className="h-[72%] aspect-[1.1] rounded-[45%] bg-line/50" />
      </div>
      <span className={`${bar} my-[3px] block h-[19px] w-2/3 sm:h-[21px]`} />
      <span className={`${bar} mt-[3px] block h-[14px] w-4/5`} />
      <div className="mt-auto space-y-2 pt-3">
        <span className={`${bar} block h-4 w-1/2`} />
        <span className={`${bar} block h-6 w-16`} />
      </div>
    </li>
  );
}

export default memo(TrainerCard);

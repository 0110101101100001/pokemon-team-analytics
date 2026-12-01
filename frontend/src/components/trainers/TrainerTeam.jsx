import { memo } from 'react';
import { FittedSprite } from '../PokemonCard';
import RubberStamp, { ROUGH_STAMP_LIMIT } from '../RubberStamp';
import MOVE_LIST from '../../data/moves.json';
import { thumbnailSpriteUrl, toPokeApiSlug } from '../../services/api';
import { DAMAGE_CLASS_LABELS } from '../moves/moveTableStyles';
import { formatSlug } from '../../utils/filters';

// Tipo e categoria de cada golpe (data/moves.json: [slug, tipo, categoria, ...]), sem ir à PokéAPI.
const MOVE_INFO = new Map(MOVE_LIST.map(([slug, type, damageClass]) => [slug, { type, damageClass }]));
// Área do sprite no card do time: 64px, o Pokémon recortado ocupa ~70% dela.
const SPRITE_BOX = { w: 64, h: 64 };

/** Golpe do time: chip com a faixa na cor do tipo; abre a ficha do golpe. */
function MoveChip({ name, onSelect }) {
  const info = MOVE_INFO.get(toPokeApiSlug(name));
  const detail = info ? `${formatSlug(info.type)} · ${DAMAGE_CLASS_LABELS[info.damageClass] ?? info.damageClass}` : null;
  return (
    <button
      type="button"
      onClick={() => onSelect(name)}
      title={detail ? `${name} (${detail})` : name}
      className="flex h-9 w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-sm border border-ink/25 bg-surface px-2 text-left font-reading text-[13px] text-ink transition-colors hover:border-ink hover:bg-paper-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text max-sm:h-11"
    >
      <span
        aria-hidden="true"
        className="h-4 w-1 shrink-0 rounded-full"
        style={{ backgroundColor: info ? `var(--type-${info.type})` : 'var(--border)' }}
      />
      <span className="min-w-0 truncate">{name}</span>
      {detail && <span className="sr-only">, {detail}</span>}
    </button>
  );
}

/** Um Pokémon do time: sprite e nome (abrem a ficha), nível, selo de ás no canto e os golpes em duas colunas. */
function TeamMemberCard({ member, entry, stampIndex, onSelectPokemon, onSelectMove }) {
  return (
    <li className="relative flex min-h-[10.5rem] flex-col rounded-sm border-[1.5px] border-ink/70 bg-paper-2 p-2.5">
      {member.isAce && (
        <RubberStamp seed={entry?.id ?? stampIndex} rough={stampIndex < ROUGH_STAMP_LIMIT} className="absolute right-2 top-2">
          Ás
        </RubberStamp>
      )}
      <button
        type="button"
        onClick={() => entry && onSelectPokemon(entry.name)}
        disabled={!entry}
        className="flex w-full cursor-pointer items-center gap-2.5 rounded-sm pr-10 text-left transition-colors hover:bg-ink/[0.06] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text disabled:cursor-default disabled:hover:bg-transparent"
      >
        <span className="flex h-16 w-16 shrink-0 items-center justify-center">
          {entry ? (
            <FittedSprite src={thumbnailSpriteUrl(entry.id)} blob={SPRITE_BOX} />
          ) : (
            <span aria-hidden="true" className="font-serif text-2xl font-bold text-ink/45">?</span>
          )}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-serif text-base font-bold text-ink">{member.name}</span>
          <span className="font-mono text-xs font-bold tabular-nums text-ink-soft">Nv. {member.level}</span>
        </span>
      </button>

      {member.moves.length > 0 && (
        <ul aria-label={`Golpes de ${member.name}`} className="mt-2 grid grid-cols-2 gap-1.5 border-t border-ink/20 pt-2">
          {member.moves.map((move, index) => (
            <li key={`${move}-${index}`} className="min-w-0">
              <MoveChip name={move} onSelect={onSelectMove} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * Time da batalha, na ordem do jogo: 3 colunas, 2 até 900px e 1 até 480px. As colunas não esticam com 1 ou 2
 * Pokémon, e os cards da mesma linha têm a mesma altura.
 */
function TrainerTeam({ team, resolve, onSelectPokemon, onSelectMove }) {
  // Ordem de cada ás entre os carimbos da tela, para o limite do filtro de borda.
  let aces = 0;
  return (
    <ul className="grid grid-cols-1 gap-2.5 min-[481px]:grid-cols-2 min-[901px]:grid-cols-3">
      {team.map((member, index) => (
        // O mesmo Pokémon pode aparecer duas vezes num time (os dois Onix de Bruno), daí o índice na chave.
        <TeamMemberCard
          key={`${member.slug}-${index}`}
          member={member}
          entry={resolve(member.slug)}
          stampIndex={member.isAce ? aces++ : -1}
          onSelectPokemon={onSelectPokemon}
          onSelectMove={onSelectMove}
        />
      ))}
    </ul>
  );
}

export default memo(TrainerTeam);

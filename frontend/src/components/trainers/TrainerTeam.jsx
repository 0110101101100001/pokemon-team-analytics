import { memo } from 'react';
import { FittedSprite } from '../PokemonCard';
import MOVE_LIST from '../../data/moves.json';
import { thumbnailSpriteUrl, toPokeApiSlug } from '../../services/api';
import { DAMAGE_CLASS_LABELS } from '../moves/moveTableStyles';
import { useTypeNames } from '../../i18n/typeLanguage';

// Tipo e categoria de cada golpe (data/moves.json: [slug, tipo, categoria, ...]), sem ir à PokéAPI.
const MOVE_INFO = new Map(MOVE_LIST.map(([slug, type, damageClass]) => [slug, { type, damageClass }]));
// Área do sprite no card do time: 64px, o Pokémon recortado ocupa ~70% dela.
const SPRITE_BOX = { w: 64, h: 64 };

/** Golpe do time: chip tingido com a cor do tipo (borda grossa à esquerda e fundo claro); abre a ficha do golpe. */
function MoveChip({ name, onSelect }) {
  const { typeLabel } = useTypeNames();
  const info = MOVE_INFO.get(toPokeApiSlug(name));
  const detail = info ? `${typeLabel(info.type)} · ${DAMAGE_CLASS_LABELS[info.damageClass] ?? info.damageClass}` : null;
  return (
    <button
      type="button"
      onClick={() => onSelect(name)}
      title={detail ? `${name} (${detail})` : name}
      className="flex h-9 w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-sm border border-l-4 border-ink/25 px-2 text-left font-reading text-[13px] text-ink transition-[filter,border-color] hover:border-ink hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text max-sm:h-11"
      style={info ? {
        borderLeftColor: `var(--type-${info.type})`,
        backgroundColor: `color-mix(in srgb, var(--type-${info.type}) 14%, var(--surface))`,
      } : { backgroundColor: 'var(--surface)' }}
    >
      <span className="min-w-0 truncate">{name}</span>
      {detail && <span className="sr-only">, {detail}</span>}
    </button>
  );
}

/** Um Pokémon do time: sprite e nome (abrem a ficha), nível (com "Ás" no ás do time) e os golpes em duas colunas. */
function TeamMemberCard({ member, entry, onSelectPokemon, onSelectMove }) {
  return (
    <li className="relative flex min-h-[10.5rem] flex-col rounded-sm border-[1.5px] border-ink/70 bg-surface-2 p-2.5">
      <button
        type="button"
        onClick={() => entry && onSelectPokemon(entry.name)}
        disabled={!entry}
        className="flex w-full cursor-pointer items-center gap-2.5 rounded-sm text-left transition-colors hover:bg-ink/[0.06] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text disabled:cursor-default disabled:hover:bg-transparent"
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
          <span className="font-reading text-xs font-bold tabular-nums text-ink-soft">Nv. {member.level}</span>
          {member.isAce && <span className="ml-1.5 font-reading text-xs font-semibold text-accent-text">· Ás</span>}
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
  return (
    <ul className="grid grid-cols-1 gap-2.5 min-[481px]:grid-cols-2 min-[901px]:grid-cols-3">
      {team.map((member, index) => (
        // O mesmo Pokémon pode aparecer duas vezes em um time (os dois Onix de Bruno), daí o índice na chave.
        <TeamMemberCard
          key={`${member.slug}-${index}`}
          member={member}
          entry={resolve(member.slug)}
          onSelectPokemon={onSelectPokemon}
          onSelectMove={onSelectMove}
        />
      ))}
    </ul>
  );
}

export default memo(TrainerTeam);

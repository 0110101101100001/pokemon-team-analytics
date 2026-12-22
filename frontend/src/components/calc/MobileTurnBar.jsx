import { memo } from 'react';
import { SkipForward } from 'lucide-react';
import { HpTrack } from './BattleScoreboard';
import { actionName, turnReady } from './TurnPanel';

/**
 * Celular e tablet: barra presa embaixo com o HP dos dois lados, a ação escolhida de cada um e o botão de passar,
 * para seguir a batalha sem voltar ao painel do turno. Abaixo do sm ela fica logo acima da navegação do site.
 * `shown` vem da seção: a barra aparece com a batalha em uso e enquanto o botão do próprio painel do turno está fora da
 * vista; no resto do tempo ela desce e some. Some também em telas largas (lg), enquanto falta um Pokémon e enquanto
 * um campo de texto tem o foco, junto com a navegação (index.css). `data-turn-bar` faz o botão de voltar ao topo subir.
 */
function MobileTurnBar({ fighters, sides, picks, trapped, shown, onPass }) {
  if (fighters.some((fighter) => !fighter)) return null;
  const { ready, replacing, over } = turnReady(sides, picks, trapped);
  const moveName = (index) => (sides[index].bide ? 'Bide' : actionName(sides[index], picks[index]));

  return (
    <div
      data-turn-bar={shown ? 'shown' : 'hidden'}
      className={`fixed inset-x-0 bottom-[calc(3.5rem+1px+env(safe-area-inset-bottom))] z-30 border-t-[1.5px] border-ink bg-surface px-4 py-2 shadow-[0_-3px_0_color-mix(in_srgb,var(--shadow-base)_12%,transparent)] transition-[transform,visibility] duration-200 ease-out motion-reduce:transition-none sm:bottom-0 sm:pb-[calc(0.5rem+env(safe-area-inset-bottom))] lg:hidden ${
        shown ? 'visible translate-y-0' : 'invisible translate-y-full'
      }`}
    >
      <div className="grid grid-cols-2 gap-3">
        {fighters.map((fighter, index) => (
          <div key={index} className="min-w-0">
            <p className="flex items-baseline justify-between gap-1 font-reading text-xs tabular-nums text-muted">
              <span className="truncate font-reading text-xs font-semibold text-ink">{fighter.name}</span>
              {fighter.current}/{fighter.max}
            </p>
            <HpTrack current={fighter.current} max={fighter.max} preview={fighter.current ? fighter.preview : null} className="mt-0.5 h-2" />
            <p className="mt-0.5 truncate font-reading text-xs text-ink-soft">{moveName(index)}</p>
          </div>
        ))}
      </div>
      <button type="button" onClick={onPass} disabled={!ready} className="btn-action mt-1.5 h-9 w-full text-sm">
        <SkipForward className="h-4 w-4" aria-hidden="true" />
        {replacing && !over ? 'Colocar em campo' : 'Passar o turno'}
      </button>
    </div>
  );
}

export default memo(MobileTurnBar);

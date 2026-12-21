import { memo, useMemo, useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { X } from 'lucide-react';
import PokemonPicker from '../../battle/PokemonPicker';
import BottomSheet from '../../layout/BottomSheet';
import SwapOptionRow from './SwapOptionRow';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { formatSlug } from '../../../utils/filters';
import { evaluateManualSwap, swapOptions } from '../../../utils/sketchEdit';
import { speciesOf } from '../../../utils/teamScore';

/**
 * Painel de troca de um membro: as 5 melhores trocas com o efeito nas notas e, no fim, qualquer Pokémon do tier.
 * Desktop: popover (Radix) ancorado abaixo dos sprites, com a seta no sprite. Celular (< 640 px): BottomSheet.
 * Fecha com Esc, clique fora ou botão; quem abriu devolve o foco ao sprite em `onClose`.
 */
function SwapPanel({ members, slotIndex, ctx, before, onSwap, onClose }) {
  const phone = useMediaQuery('(max-width: 639px)');
  const [manual, setManual] = useState(null);
  const name = formatSlug(members[slotIndex].pokemon.name);
  const options = useMemo(() => swapOptions(members, slotIndex, ctx, { before }), [members, slotIndex, ctx, before]);
  const taken = useMemo(() => new Set(members.map((member) => speciesOf(member.pokemon))), [members]);

  const pickManual = (entry) => setManual({ entry, result: evaluateManualSwap(members, slotIndex, entry, ctx) });

  // A rolagem fica aqui dentro, para não cortar a seta do popover.
  const content = (
    <div className="min-h-0 overflow-y-auto overflow-x-hidden p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h4 className="font-serif text-base font-bold text-smeargle-text">Trocar {name}</h4>
        <button type="button" data-autofocus onClick={onClose} aria-label="Fechar" className="cursor-pointer rounded-full p-1.5 text-umber hover:bg-umber/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {options.length ? (
        <ul className="space-y-1.5">
          {options.map((option) => <SwapOptionRow key={option.pokemon.id} option={option} onSwap={onSwap} />)}
        </ul>
      ) : (
        <p className="font-reading text-xs text-smeargle-textDim">Nenhum Pokémon do tier cabe neste slot com as regras do plano.</p>
      )}

      <div className="mt-3 border-t border-umber/15 pt-2.5">
        <p className="paper-label">Escolher outro Pokémon…</p>
        <PokemonPicker pool={ctx.tierPool} onPick={pickManual} excludedSpecies={taken} label={`Escolher quem entra no lugar de ${name}`} placeholder="Buscar no tier..." />
        {manual && (
          'error' in manual.result ? (
            <p role="alert" className="mt-2 text-xs font-semibold text-vermilion-deep">
              {formatSlug(manual.entry.name)} não pode entrar: {manual.result.error}.
            </p>
          ) : (
            <ul className="mt-2">
              <SwapOptionRow option={manual.result} onSwap={onSwap} actionLabel="Confirmar" />
            </ul>
          )
        )}
      </div>
    </div>
  );

  if (phone) return <BottomSheet label={`Trocar ${name}`} onClose={onClose} className="bg-paper text-ink">{content}</BottomSheet>;

  return (
    <Popover.Root open onOpenChange={(open) => !open && onClose()}>
      {/* A âncora é a faixa dos sprites inteira: o popover tem a largura dela e abre logo abaixo. */}
      <Popover.Anchor asChild>
        <span aria-hidden="true" className="pointer-events-none absolute inset-0" />
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={8}
          aria-label={`Trocar ${name}`}
          // Tocar em outro sprite troca o membro em vez de só fechar: quem abriu cuida disso.
          onInteractOutside={(event) => { if (event.target.closest?.('[data-sketch-slot]')) event.preventDefault(); }}
          onCloseAutoFocus={(event) => event.preventDefault()}
          className="relative z-30 flex max-h-[28rem] w-[var(--radix-popper-anchor-width)] flex-col rounded-sketch border border-ink/25 bg-paper shadow-hard focus:outline-none"
        >
          {/* Seta apontando para o sprite do membro. */}
          <span
            aria-hidden="true"
            className="absolute -top-1.5 h-3 w-3 rotate-45 border-l border-t border-ink/25 bg-paper"
            style={{ left: `calc(${((slotIndex + 0.5) / members.length) * 100}% - 6px)` }}
          />
          {content}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export default memo(SwapPanel);

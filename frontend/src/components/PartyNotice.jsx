import { memo } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { partyThemeFor } from '../theme/themes';
import { usePartyOffer } from '../theme/useTheme';

// O convite de cada festa (partyThemeFor).
const INVITES = {
  heracross: { label: 'Convite do aniversário', text: 'Hoje é dia de festa na Smearglepedia. Experimentar o tema de aniversário?' },
  maushold: { label: 'Convite do Dia dos Namorados', text: 'Hoje é Dia dos Namorados. Experimentar o tema do Maushold?' },
};

/*
  Convite do dia de festa (aniversário do site em 9/10, Dias dos Namorados em 14/2 e 12/6) para quem escolheu outro tema: fixo no topo, logo abaixo
  do header, sem empurrar a página. "Experimentar" vale só hoje e não grava na conta; "Agora não" (ou o X) só fecha.
  Uma vez no dia (themeController).
*/
function PartyNotice() {
  const { offer, accept, decline } = usePartyOffer();
  const invite = INVITES[partyThemeFor()];
  if (!offer || !invite) return null;
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 top-[calc(var(--app-header-reserve,136px)+0.5rem)] z-30 flex justify-center px-4">
      <div
        role="region"
        aria-label={invite.label}
        className="pointer-events-auto flex max-w-lg flex-wrap items-center gap-x-3 gap-y-2 rounded-sm border-[1.5px] border-ink bg-paper py-2 pl-3 pr-1.5 font-reading text-sm text-ink shadow-hard animate-bubble-pop motion-reduce:animate-none"
      >
        <p className="min-w-0 basis-full sm:basis-auto sm:flex-1">{invite.text}</p>
        <span className="ml-auto flex items-center gap-1">
          <button type="button" onClick={accept} className="btn-action h-9 px-3 text-sm">
            Experimentar
          </button>
          <button type="button" onClick={decline} className="cursor-pointer rounded-sm px-2 py-1 font-semibold text-ink-soft underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt">
            Agora não
          </button>
          <button
            type="button"
            onClick={decline}
            aria-label="Fechar o convite"
            className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink-soft transition-colors hover:bg-paper-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </span>
      </div>
    </div>,
    document.body,
  );
}

export default memo(PartyNotice);

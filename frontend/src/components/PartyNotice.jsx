import { memo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { partyThemeFor } from '../theme/themes';
import { usePartyOffer } from '../theme/useTheme';
import { animatedSpriteUrl, thumbnailSpriteUrl } from '../services/api';
import { useDataSaver } from '../hooks/useDataSaver';
import { useReducedMotion } from '../hooks/useReducedMotion';

// O convite de cada festa (partyThemeFor). `title` em destaque acima do texto; `sprite`: o nº da Pokédex do Pokémon
// que aparece ao lado (o GIF de Black/White; parado com movimento reduzido ou economia de dados).
const INVITES = {
  heracross: {
    label: 'Convite do aniversário',
    title: 'Hey, listen!',
    text: 'Hoje é aniversário do dev.',
    accept: 'Usar o tema para comemorar',
    sprite: 214,
  },
  nickit: {
    label: 'Convite de Devoradores de Estrelas',
    title: 'Amaze! Amaze! Amaze!',
    text: 'Devoradores de Estrelas estreou no Brasil em um 19 de março. Usar o tema do Nickit hoje?',
    accept: 'Experimentar',
    sprite: 827,
  },
  serperior: {
    label: 'Convite do Dia de Star Wars',
    title: 'Que a Força esteja com o seu time!',
    text: 'Hoje é o Dia de Star Wars. Usar o tema do Serperior?',
    accept: 'Experimentar',
    sprite: 497,
  },
  eevee: {
    label: 'Convite do Dia Nacional do Café',
    title: 'O café está na mesa!',
    text: 'Hoje é o Dia Nacional do Café. Usar o tema da Eevee antes que esfrie?',
    accept: 'Experimentar',
    sprite: 133,
  },
  mimikyu: {
    label: 'Convite de Halloween',
    title: 'Alô? É Halloween.',
    text: 'Qual é o seu filme de terror favorito? Pense nele e use o tema do Mimikyu hoje.',
    accept: 'Experimentar',
    sprite: 778,
  },
  'mr-rime': {
    label: 'Convite de Noites Brancas',
    title: 'Tiro o chapéu!',
    text: 'Dostoiévski nasceu em um 11 de novembro. Usar o tema de Noites Brancas hoje?',
    accept: 'Experimentar',
    sprite: 866,
  },
  maushold: { label: 'Convite do Dia dos Namorados', text: 'Hoje é Dia dos Namorados. Experimentar o tema do Maushold?', accept: 'Experimentar' },
};

/** O Pokémon da festa em pixel art; se o GIF falhar, o sprite parado. */
function InviteSprite({ id }) {
  const dataSaver = useDataSaver();
  const reduceMotion = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const animated = !dataSaver && !reduceMotion && !failed;
  return (
    <img
      src={animated ? animatedSpriteUrl(id) : thumbnailSpriteUrl(id)}
      alt=""
      width={72}
      height={72}
      onError={() => setFailed(true)}
      className="h-[72px] w-[72px] shrink-0 object-contain [image-rendering:pixelated]"
    />
  );
}

/*
  Convite do dia de festa (aniversário do site em 9/10, Dias dos Namorados em 14/2 e 12/6, estreia de Devoradores de
  Estrelas em 19/3, Dia de Star Wars em 4/5, Dia Nacional do Café em 24/5, Halloween em 31/10, aniversário de Dostoiévski em
  11/11) para quem escolheu outro tema: fixo no topo, logo abaixo do header, sem empurrar a página. O botão principal aplica
  o tema só hoje e não grava na conta; "Agora não" (ou o X) só fecha. Uma vez no dia (themeController).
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
        className="pointer-events-auto relative flex max-w-lg items-center gap-3 rounded-sm border-[1.5px] border-ink bg-surface py-2 pl-3 pr-9 font-reading text-sm text-ink shadow-hard animate-bubble-pop motion-reduce:animate-none"
      >
        {invite.sprite && <InviteSprite id={invite.sprite} />}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2">
          <p className="min-w-0 basis-full sm:basis-auto sm:flex-1">
            {invite.title && <strong className="block font-serif text-base font-bold">{invite.title}</strong>}
            {invite.text}
          </p>
          <span className="flex flex-wrap items-center gap-1">
            <button type="button" onClick={accept} className="btn-action h-9 px-3 text-sm">
              {invite.accept}
            </button>
            <button type="button" onClick={decline} className="cursor-pointer rounded-sm px-2 py-1 font-semibold text-ink-soft underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt">
              Agora não
            </button>
          </span>
        </div>
        <button
          type="button"
          onClick={decline}
          aria-label="Fechar o convite"
          className="absolute right-1.5 top-1.5 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm text-ink-soft transition-colors hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>,
    document.body,
  );
}

export default memo(PartyNotice);

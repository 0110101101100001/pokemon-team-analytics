import { memo, useEffect, useState } from 'react';
import { fetchSmogonEdition } from '../../services/smogonMeta';
import { thumbnailSpriteUrl } from '../../services/api';
import { useSpriteSource } from '../../hooks/useSpriteSource';
import { FOOTER } from '../../copy/footer';

const SMEARGLE_ID = 235;
const LINK = 'underline decoration-ink/30 underline-offset-2 hover:text-ink hover:decoration-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';

/** '2026-10' → 'outubro de 2026'. */
export function editionLabel(month) {
  const [year, monthIndex] = month.split('-').map(Number);
  return new Date(year, monthIndex - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
}

function SmeargleSprite() {
  const [src, onError] = useSpriteSource(thumbnailSpriteUrl(SMEARGLE_ID));
  if (!src) return null;
  return <img src={src} onError={onError} alt="" aria-hidden="true" width={48} height={48} loading="lazy" decoding="async" className="h-12 w-12 [image-rendering:pixelated]" />;
}

/**
 * Rodapé mínimo, como o colofão de uma publicação: o Smeargle pequeno, o nome com a edição (o mês dos dados de uso da
 * Smogon), os créditos dos dados, versão e ano, e o "Sobre". Textos em copy/footer.js.
 */
function Colophon({ onOpenAbout }) {
  const [edition, setEdition] = useState(null);

  useEffect(() => {
    let active = true;
    fetchSmogonEdition()
      .then((month) => active && month && setEdition(editionLabel(month)))
      .catch((error) => console.warn('Edição da Smogon indisponível:', error));
    return () => { active = false; };
  }, []);

  return (
    <footer className="page-container flex flex-col items-center gap-1.5 pb-24 pt-2 text-center font-reading text-sm text-ink-soft">
      <SmeargleSprite />
      <p>
        <span className="font-serif font-bold text-ink">{FOOTER.name}</span>
        {edition && (
          <>
            {' · '}
            <span>{FOOTER.editionPrefix} {edition}</span>
          </>
        )}
      </p>
      <p className="text-xs">
        {FOOTER.creditsLabel}{' '}
        {FOOTER.credits.map(({ label, href }, index) => (
          <span key={label}>
            {index > 0 && ' · '}
            {href ? <a href={href} target="_blank" rel="noreferrer" className={LINK}>{label}</a> : label}
          </span>
        ))}
      </p>
      <p className="flex items-center gap-1 text-xs">
        <span>{[FOOTER.version, FOOTER.year ?? new Date().getFullYear()].filter(Boolean).join(' · ')}</span>
        {onOpenAbout && (
          <>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={onOpenAbout} className={`inline-flex min-h-11 cursor-pointer items-center px-1 ${LINK}`}>
              {FOOTER.about}
            </button>
          </>
        )}
      </p>
    </footer>
  );
}

export default memo(Colophon);

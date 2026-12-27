import { memo, useState } from 'react';
import { SPRITES_BASE, spriteRawUrl } from '../services/sprites';
import { stateCopy } from '../copy/states';
import { DEATH_TITLE, NOT_FOUND_TITLE, PRECEPT_STATES, randomPrecept, useBirthdayTheme } from '../theme/birthday';
import { SEARCH_STATES, useThemeCopy } from '../theme/themeCopy';
import { prefersReducedMotion } from '../utils/motion';

const SMEARGLE_ID = 235;
const SHOWDOWN_GIF = `${SPRITES_BASE}/pokemon/other/showdown/${SMEARGLE_ID}.gif`;
const STATIC_SPRITE = `${SPRITES_BASE}/pokemon/${SMEARGLE_ID}.png`;
// Altura-alvo do Smeargle: a escala é o maior múltiplo inteiro do tamanho natural que não passa dela (mínimo 1×).
const TARGET_HEIGHT = 112;


// Ordem de tentativa: o GIF do Showdown (o sprite parado com movimento reduzido), cada um pela CDN e pelo GitHub.
const sourcesFor = (reduced) => (reduced ? [STATIC_SPRITE] : [SHOWDOWN_GIF, STATIC_SPRITE])
  .flatMap((url) => [url, spriteRawUrl(url)]);

/**
 * A ilustração de todos os estados: só o Smeargle animado, sem filtro nem transparência, em escala inteira e
 * pixelado. A área tem altura fixa enquanto o GIF carrega, e a imagem só aparece já no tamanho final. Decorativo.
 */
function Illustration() {
  const [sources] = useState(() => sourcesFor(prefersReducedMotion()));
  const [index, setIndex] = useState(0);
  const [size, setSize] = useState(null);
  const onLoad = (event) => {
    const { naturalWidth: width, naturalHeight: height } = event.currentTarget;
    const scale = Math.max(1, Math.floor(TARGET_HEIGHT / height));
    setSize({ width: width * scale, height: height * scale });
  };
  if (index >= sources.length) return <div aria-hidden="true" className="h-[128px]" />;
  return (
    <div aria-hidden="true" className="flex min-h-[128px] items-center justify-center">
      <img
        key={sources[index]}
        src={sources[index]}
        alt=""
        aria-hidden="true"
        decoding="async"
        onLoad={onLoad}
        onError={() => {
          setSize(null);
          setIndex((value) => value + 1);
        }}
        className="max-w-none [image-rendering:pixelated]"
        style={size ?? { visibility: 'hidden' }}
      />
    </div>
  );
}

/**
 * Estado sem conteúdo: lista vazia, busca sem resultado, falha de rede, página inexistente. Os textos vêm de
 * copy/states.js pela chave `copy` (`values` preenche os marcadores); a ilustração é a mesma em todos.
 * `action`: { onClick } ou { href }, com o rótulo do próprio estado; sem `action` (ou sem rótulo), sem botão.
 * `role`: 'status' (vazio) ou 'alert' (erro). `children` entra depois do botão (a busca da 404). `titleAs`: 'h1' quando o
 * estado é a página inteira (404).
 */
function EmptyState({ copy = 'pokedexSearch', values, action, role = 'status', className = 'py-16', titleAs: Title = 'p', children }) {
  const text = stateCopy(copy, values);
  // Aniversário: o texto troca pela referência, sem somar frases. No erro de rede, o "VOCÊ MORREU" do Dark Souls no
  // lugar do título; na 404, o "funciona na minha máquina"; nas buscas vazias, um preceito do Zote (Hollow Knight) no
  // lugar da dica, sorteado uma vez por estado montado.
  const birthday = useBirthdayTheme();
  const [precept] = useState(() => randomPrecept());
  const died = birthday && copy === 'networkError';
  const showPrecept = birthday && PRECEPT_STATES.has(copy);
  // Temas de livros (Nickit, Mr. Rime, Chandelure e Eevee): o personagem fala no lugar da dica das buscas sem resultado, com
  // uma frase sorteada por estado montado; a 404 e o erro de rede têm textos próprios (theme/themeCopy.js).
  const themed = useThemeCopy();
  const [roll] = useState(() => Math.random());
  const line = themed && SEARCH_STATES.has(copy) ? themed.lines[Math.floor(roll * themed.lines.length)] : null;
  const notFound = copy === 'notFound' ? themed?.notFound : null;
  const label = action?.label ?? notFound?.action ?? text.action;
  const description = notFound?.description ?? text.description;
  let { title } = text;
  if (birthday && copy === 'notFound') title = NOT_FOUND_TITLE;
  else if (notFound) title = notFound.title;
  else if (themed && copy === 'networkError') title = themed.networkError;
  return (
    <div role={role} className={`col-span-full flex flex-col items-center justify-center text-center ${className}`}>
      {died ? (
        <Title className="you-died w-full py-4 font-serif text-4xl font-normal uppercase tracking-[0.25em] sm:text-5xl">
          {DEATH_TITLE}
        </Title>
      ) : (
        <>
          <Illustration />
          <Title className="mt-4 font-serif text-xl font-bold leading-tight text-ink">{title}</Title>
        </>
      )}
      {showPrecept ? (
        <p className="mt-1.5 max-w-sm font-reading text-sm italic text-ink-soft">
          <span className="font-semibold not-italic text-ink">Preceito {precept.number} do Zote:</span> {precept.text}
        </p>
      ) : line ? (
        <p className="mt-1.5 max-w-sm font-reading text-sm italic text-ink-soft">
          <span className="font-semibold not-italic text-ink">{themed.speaker}:</span> {line}
        </p>
      ) : (
        description && <p className="mt-1.5 max-w-sm font-reading text-sm text-ink-soft">{description}</p>
      )}
      {action && label && (action.href
        ? <a href={action.href} className="btn-action mt-5">{label}</a>
        : <button type="button" onClick={action.onClick} className="btn-action mt-5">{label}</button>)}
      {children}
    </div>
  );
}

export default memo(EmptyState);

import { Suspense, lazy, useEffect, useRef } from 'react';
import { SmeargleSway } from './SmeargleLoader';
import { useModalBehavior } from '../hooks/useModalBehavior';
import { formatSlug } from '../utils/filters';
import { preloadHeroSprite } from '../services/sprites';
import { preferencesStore } from '../preferences/usePreferences';

export const loadPokemonDrawer = () => import('./PokemonDrawer');
const PokemonDrawer = lazy(loadPokemonDrawer);

function DrawerFallback() {
  return <SmeargleSway label="Molhando o pincel..." className="h-full" />;
}

/**
 * A ficha do Pokémon em modal: Esc fecha, a página por trás não rola e o foco volta ao card ao fechar. No celular ocupa
 * a tela inteira (100dvh, que acompanha a barra do navegador); do sm em diante, é uma janela no meio da tela.
 */
export default function PokemonSheet({ pokemonName, onClose, ...drawerProps }) {
  const dialogRef = useRef(null);
  useModalBehavior(onClose, dialogRef);

  // O sprite começa a baixar já na abertura, junto com o código da ficha e os dados da PokéAPI, em vez de esperar
  // os dois. O número vem da grade; o estilo e o shiny, das preferências (os mesmos que a ficha vai usar).
  const { gridEntries } = drawerProps;
  useEffect(() => {
    const id = gridEntries?.get(pokemonName)?.id;
    const { shiny_sprites: shiny, sprite_style: style } = preferencesStore.getState().values;
    preloadHeroSprite(id, { shiny, style });
  }, [pokemonName, gridEntries]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-0 animate-fade-in motion-reduce:animate-none md:bg-scrim/80 sm:p-6"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Ficha de ${formatSlug(pokemonName)}`}
        tabIndex={-1}
        className="flex h-[100dvh] w-full max-w-5xl flex-col overflow-hidden bg-page shadow-panel animate-bubble-pop focus:outline-none motion-reduce:animate-none sm:h-[85vh] sm:rounded-md sm:border-[1.5px] sm:border-ink"
        onClick={(e) => e.stopPropagation()}
      >
        <Suspense fallback={<DrawerFallback />}>
          {/* A chave remonta a ficha ao trocar de Pokémon (pela árvore evolutiva): volta ao topo e à aba inicial. */}
          <PokemonDrawer key={pokemonName} pokemonName={pokemonName} onClose={onClose} {...drawerProps} />
        </Suspense>
      </div>
    </div>
  );
}

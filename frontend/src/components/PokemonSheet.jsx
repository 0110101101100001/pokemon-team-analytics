import { Suspense, lazy, useEffect, useMemo } from 'react';
import { SmeargleSway } from './SmeargleLoader';
import RecordModal from './layout/RecordModal';
import { formatSlug } from '../utils/filters';
import { preloadHeroSprite } from '../services/sprites';
import { preferencesStore } from '../preferences/usePreferences';
import { spriteStyleFor } from '../hooks/useDataSaver';

export const loadPokemonDrawer = () => import('./PokemonDrawer');
const PokemonDrawer = lazy(loadPokemonDrawer);

function DrawerFallback() {
  return <SmeargleSway label="Carregando..." className="h-full" />;
}

const asRecord = (name) => name && { key: name, name: formatSlug(name) };

/**
 * A ficha do Pokémon na moldura comum das fichas (RecordModal): Esc fecha, a página por trás não rola, o foco volta ao
 * card ao fechar e Anterior/Próximo (← →) andam pela Pokédex em ordem de número. No celular ocupa a tela inteira
 * (100dvh, que acompanha a barra do navegador); do sm em diante, é uma janela no meio da tela.
 */
export default function PokemonSheet({ pokemonName, onClose, ...drawerProps }) {
  // O sprite começa a baixar já na abertura, junto com o código da ficha e os dados da PokéAPI, em vez de esperar
  // os dois. O número vem da grade; o estilo e o shiny, das preferências (os mesmos que a ficha vai usar; com a
  // economia de dados, o 2D parado).
  const { gridEntries, onSelectPokemon } = drawerProps;
  useEffect(() => {
    const id = gridEntries?.get(pokemonName)?.id;
    const { shiny_sprites: shiny, sprite_style: chosen } = preferencesStore.getState().values;
    preloadHeroSprite(id, { shiny, style: spriteStyleFor(chosen, undefined, 'hero') });
  }, [pokemonName, gridEntries]);

  const order = useMemo(() => (gridEntries ? [...gridEntries.keys()] : []), [gridEntries]);
  const index = order.indexOf(pokemonName);
  const previous = index > 0 ? asRecord(order[index - 1]) : null;
  const next = index >= 0 && index < order.length - 1 ? asRecord(order[index + 1]) : null;
  const navProps = { previous, next, onNavigate: onSelectPokemon };

  return (
    <RecordModal
      label={`Ficha de ${formatSlug(pokemonName)}`}
      onClose={onClose}
      {...navProps}
      overlayClassName="p-0 sm:p-6"
      className="h-[100dvh] w-full max-w-5xl overflow-hidden bg-page shadow-panel sm:h-[85vh] sm:rounded-md sm:border-[1.5px] sm:border-ink"
    >
      <Suspense fallback={<DrawerFallback />}>
        {/* A chave remonta a ficha ao trocar de Pokémon (pela árvore evolutiva): volta ao topo e à aba inicial. */}
        <PokemonDrawer key={pokemonName} pokemonName={pokemonName} onClose={onClose} navProps={navProps} {...drawerProps} />
      </Suspense>
    </RecordModal>
  );
}

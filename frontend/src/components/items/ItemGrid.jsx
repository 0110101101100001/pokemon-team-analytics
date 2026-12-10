import { memo, useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import ShowMoreButton from '../ShowMoreButton';
import { useIncrementalList } from '../../hooks/useIncrementalList';
import { itemSpriteUrl } from '../../services/api';
import { fetchStaticJson } from '../../services/staticData';
import { categoryLabel } from '../../data/itemCategories';
import { itemName } from '../../utils/itemNames';
import { tidyEffectText } from '../../utils/effectText';
import EmptyState from '../EmptyState';
import { useEffectTranslation } from '../../hooks/useEffectTranslation';

const BATCH_SIZE = 60;

function ItemSprite({ name, size }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Package className="h-4 w-4 text-umber/60" aria-hidden="true" />;
  return (
    <img
      src={itemSpriteUrl(name)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      className="object-contain [image-rendering:pixelated]"
    />
  );
}

/**
 * Efeito de cada item ({ nome: texto }, public/data/item-effects.json, ~40 KB com gzip), baixado uma vez.
 * null até chegar (ou se falhar: a lista segue sem o efeito).
 */
function useItemEffects() {
  const [effects, setEffects] = useState(null);
  useEffect(() => {
    if (effects) return undefined;
    let active = true;
    fetchStaticJson('item-effects.json')
      .then((data) => active && data && setEffects(data))
      .catch((error) => console.warn('Efeitos dos itens indisponíveis:', error));
    return () => { active = false; };
  }, [effects]);
  return effects;
}

/**
 * Linha da lista: sprite e nome e, ao lado (no celular, embaixo), o efeito em até duas linhas.
 * O texto vem da PokéAPI só em inglês (lang="en"), ou da tradução feita por IA (lang="pt-BR").
 */
const ItemRow = memo(function ItemRow({ item, effect, lang = 'en', onSelect }) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(item.name)}
        className="grid w-full cursor-pointer grid-cols-[2rem_minmax(0,1fr)] items-start gap-x-3 gap-y-1 px-3 py-2.5 text-left transition-colors hover:bg-ink/[0.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt sm:grid-cols-[2rem_minmax(0,13rem)_minmax(0,1fr)] lg:grid-cols-[2rem_minmax(0,16rem)_minmax(0,1fr)]"
      >
        <span className="row-span-2 flex h-8 w-8 items-center justify-center self-center sm:row-span-1">
          <ItemSprite name={item.name} size={30} />
        </span>
        <span className="min-w-0 truncate pt-0.5 font-reading text-[15px] font-semibold text-ink">{itemName(item.name)}</span>
        <span lang={lang} className="line-clamp-2 min-h-[2.75em] font-reading text-[13px] leading-snug text-ink-soft sm:text-sm">
          {tidyEffectText(effect) ?? (effect === undefined ? '' : '—')}
        </span>
      </button>
    </li>
  );
});

// Título de uma categoria: uma faixa dentro da lista, antes do primeiro item dela.
function CategoryTitle({ category }) {
  return (
    <li className="bg-paper-2 px-3 py-1.5">
      <h2 className="font-serif text-base font-bold text-ink">{categoryLabel(category)}</h2>
    </li>
  );
}

// Na ordem por grupo, os itens chegam ordenados por categoria: cada uma ganha um título antes do primeiro item dela.
// Na alfabética, sem títulos.
function withTitles(items, renderItem, grouped) {
  if (!grouped) return items.map(renderItem);
  return items.flatMap((item, index) => {
    const node = renderItem(item);
    if (index > 0 && items[index - 1].category === item.category) return [node];
    return [<CategoryTitle key={`title-${item.category}`} category={item.category} />, node];
  });
}

/**
 * Itens em lista (linhas com o efeito), em lotes: os próximos só são montados quando o fim da lista se aproxima.
 * A categoria aparece uma vez, como título, e não em cada item.
 */
function ItemGrid({ items, onSelect, grouped = false, onClearFilters }) {
  const batch = useIncrementalList(items, BATCH_SIZE);
  const effects = useItemEffects();
  // Com a tradução ligada, o efeito traduzido por IA entra no lugar do inglês (os itens fora de batalha não têm).
  const { translate } = useEffectTranslation('item');
  const renderRow = (item) => {
    const translated = translate(item.name);
    return (
      <ItemRow
        key={item.name}
        item={item}
        effect={translated ? translated.text : effects ? (effects[item.name] ?? null) : undefined}
        lang={translated ? 'pt-BR' : 'en'}
        onSelect={onSelect}
      />
    );
  };

  if (items.length === 0) {
    return <EmptyState copy="items" action={onClearFilters && { onClick: onClearFilters }} />;
  }

  return (
    <>
      <ul className="paper-card divide-y divide-ink/10 overflow-hidden">
        {withTitles(batch.visible, renderRow, grouped)}
      </ul>
      <ShowMoreButton list={batch} className="mt-8" />
    </>
  );
}

export default memo(ItemGrid);

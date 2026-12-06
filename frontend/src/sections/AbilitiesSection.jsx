import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import AbilityTable from '../components/abilities/AbilityTable';
import MoveAbilityModal from '../components/MoveAbilityModal';
import { HeaderSearch, HeaderSelect, OPTION_CLASS } from '../components/layout/HeaderControls';
import HeaderToolbar, { ToolbarRow } from '../components/layout/HeaderToolbar';
import MobileFilters from '../components/layout/MobileFilters';
import SectionHeading, { ResultCount } from '../components/layout/SectionHeading';
import ABILITY_LIST from '../data/abilities.json';
import { fetchPokemonList } from '../services/api';
import { GENERATIONS, formatSlug } from '../utils/filters';
import { createTextMatcher, searchKey } from '../utils/textMatch';
import { ABILITY_CATEGORIES, CATEGORIES_BY_ABILITY } from '../data/abilityCategories';
import { useConsumeHashParam } from '../hooks/useHashParam';
import { SEARCH_PARAM } from '../navigation/sections';

// abilities.json (scripts/build-abilities.mjs): [slug, geração, efeito curto em inglês, [[id do Pokémon, oculta]]].
const ABILITIES = ABILITY_LIST.map(([slug, generation, effect, holders]) => ({
  slug,
  generation,
  effect,
  holders,
  categories: CATEGORIES_BY_ABILITY.get(slug) ?? [],
}));
// A busca também acha pelo Pokémon ("garchomp" → Sand Veil e Rough Skin) a partir de 3 letras; antes disso, só pelo
// nome da habilidade, para não listar quase tudo.
const POKEMON_SEARCH_MIN = 3;
const HOLDERS_BY_SLUG = new Map(ABILITIES.map((ability) => [ability.slug, ability.holders]));

// Nome de cada id pelo índice completo da Pokédex: as Megas e outras formas fora da grade também têm habilidade.
let nameByIdRequest = null;
const loadNameById = () => {
  nameByIdRequest ??= fetchPokemonList()
    .then((list) => new Map(list.map(({ name, url }) => [Number(url.split('/').at(-2)), name])))
    .catch((error) => {
      nameByIdRequest = null;
      throw error;
    });
  return nameByIdRequest;
};

// Quem tem a habilidade, com a oculta marcada.
const loadHolders = (slug) => loadNameById().then((nameById) =>
  (HOLDERS_BY_SLUG.get(slug) ?? []).flatMap(([id, hidden]) => {
    const name = nameById.get(id);
    return name ? [{ name, id, hidden: hidden === 1 }] : [];
  }));


export default function AbilitiesSection({ entryByName, onSelectPokemon }) {
  const [query, setQuery] = useState('');
  const [generation, setGeneration] = useState('');
  const [category, setCategory] = useState('');
  const [openAbility, setOpenAbility] = useState(null);
  const [detail, setDetail] = useState(null);

  const deferredQuery = useDeferredValue(query);

  // Nome de cada id da Pokédex, para achar a habilidade pelo Pokémon que a tem.
  const nameById = useMemo(
    () => new Map([...(entryByName?.values() ?? [])].map((entry) => [entry.id, entry.name])),
    [entryByName],
  );

  const abilities = useMemo(() => {
    const matches = createTextMatcher(deferredQuery);
    const byPokemon = searchKey(deferredQuery).length >= POKEMON_SEARCH_MIN;
    return ABILITIES.flatMap((ability) => {
      if (generation && ability.generation !== Number(generation)) return [];
      if (category && !ability.categories.includes(category)) return [];
      if (matches(ability.slug)) return [ability];
      if (!byPokemon) return [];
      // Achada pelo Pokémon: a linha mostra quem foi achado.
      const found = ability.holders.map(([id]) => nameById.get(id)).filter((name) => name && matches(name));
      return found.length ? [{ ...ability, matchedPokemon: found }] : [];
    });
  }, [generation, category, deferredQuery, nameById]);

  const handleQuery = useCallback((e) => setQuery(e.target.value), []);
  useConsumeHashParam(SEARCH_PARAM, (slug) => {
    setQuery(formatSlug(slug));
    setOpenAbility(slug);
  });
  const toggleAbility = useCallback((slug) => setOpenAbility((current) => (current === slug ? null : slug)), []);
  const closeDetail = useCallback(() => setDetail(null), []);

  const count = abilities.length;

  const categorySelect = (
    <HeaderSelect label="Filtrar por categoria da habilidade" value={category} onChange={(e) => setCategory(e.target.value)} className="lg:w-44 lg:shrink-0">
      <option value="" className={OPTION_CLASS}>Todas as categorias</option>
      {ABILITY_CATEGORIES.map(({ value, label }) => (
        <option key={value} value={value} className={OPTION_CLASS}>{label}</option>
      ))}
    </HeaderSelect>
  );
  const generationSelect = (
    <HeaderSelect label="Filtrar por geração da habilidade" value={generation} onChange={(e) => setGeneration(e.target.value)} className="lg:w-52 lg:shrink-0">
      <option value="" className={OPTION_CLASS}>Todas as gerações</option>
      {GENERATIONS.filter((gen) => Number(gen.value) >= 3).map((gen) => (
        <option key={gen.value} value={gen.value} className={OPTION_CLASS}>{gen.label}</option>
      ))}
    </HeaderSelect>
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <HeaderToolbar>
        <ToolbarRow rowFrom="lg">
          <div className="flex gap-1.5 lg:contents">
            <HeaderSearch label="Pesquisar habilidade pelo nome ou pelo Pokémon" placeholder="Habilidade ou Pokémon..." value={query} onChange={handleQuery} />
            <MobileFilters count={(generation ? 1 : 0) + (category ? 1 : 0)} onClear={() => { setGeneration(''); setCategory(''); }}>
              <div className="grid grid-cols-2 gap-1.5 max-sm:grid-cols-1 sm:gap-2 lg:contents">{categorySelect}{generationSelect}</div>
            </MobileFilters>
          </div>
          <div className="max-sm:hidden lg:contents">
            <div className="grid grid-cols-2 gap-2 lg:contents">{categorySelect}{generationSelect}</div>
          </div>
        </ToolbarRow>
      </HeaderToolbar>

      <SectionHeading
        title="Habilidades"
        subtitle={<ResultCount count={count} singular="habilidade" plural="habilidades" query={deferredQuery} />}
      />

      <AbilityTable
        abilities={abilities}
        openAbility={openAbility}
        onToggleAbility={toggleAbility}
        onSelectAbility={setDetail}
        loadHolders={loadHolders}
        entryByName={entryByName}
        onSelectPokemon={onSelectPokemon}
      />

      {detail && <MoveAbilityModal kind="ability" name={detail} onClose={closeDetail} />}
    </div>
  );
}

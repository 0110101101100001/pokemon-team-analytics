/*
  Slugs da PokéAPI → nomes do Showdown, como a @smogon/calc espera. A busca é pelo ID do Showdown (o nome em minúsculas,
  só letras e números) nos dados da geração (`gen`, um Generation da biblioteca), que devolvem a grafia certa
  ("charizard-mega-y" → "Charizard-Mega-Y"). As exceções cobrem formas que a PokéAPI nomeia de outro jeito; o resto cai
  tirando o último pedaço do slug ("landorus-incarnate" → "Landorus").
*/

// Conversões já feitas, por geração: a calculadora e o Esboço pedem os mesmos nomes a cada conta.
const memo = new WeakMap();
function remembered(gen, key, convert) {
  let names = memo.get(gen);
  if (!names) memo.set(gen, (names = new Map()));
  if (!names.has(key)) names.set(key, convert());
  return names.get(key);
}

/** ID do Showdown: minúsculas, só letras e números. */
export const toShowdownId = (value) => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

// Formas com nome diferente na PokéAPI. Chave: slug da PokéAPI; valor: ID do Showdown.
const SPECIES_EXCEPTIONS = {
  'necrozma-dusk': 'necrozmaduskmane',
  'necrozma-dawn': 'necrozmadawnwings',
  'minior-red-meteor': 'miniormeteor',
};

/** Variações do slug, da mais específica para a mais curta. */
function speciesCandidates(slug) {
  const normalized = slug
    .replace(/-female$/, '-f')
    .replace(/-male$/, '')
    .replace(/-(combat|blaze|aqua)-breed$/, '-$1')
    .replace(/-(wellspring|hearthflame|cornerstone)-mask$/, '-$1')
    .replace(/-teal-mask$/, '');
  const parts = normalized.split('-');
  const candidates = [];
  if (SPECIES_EXCEPTIONS[slug]) candidates.push(SPECIES_EXCEPTIONS[slug]);
  for (let size = parts.length; size >= 1; size -= 1) candidates.push(toShowdownId(parts.slice(0, size).join('-')));
  return candidates;
}

/** Nome da espécie ou forma no Showdown; null se a geração não a tem. */
export function speciesName(gen, slug) {
  if (!slug) return null;
  return remembered(gen, `species:${slug}`, () => {
    for (const id of speciesCandidates(slug)) {
      const species = gen.species.get(id);
      if (species) return species.name;
    }
    return null;
  });
}

const TYPE_NAMES = {
  normal: 'Normal', fire: 'Fire', water: 'Water', electric: 'Electric', grass: 'Grass', ice: 'Ice', fighting: 'Fighting',
  poison: 'Poison', ground: 'Ground', flying: 'Flying', psychic: 'Psychic', bug: 'Bug', rock: 'Rock', ghost: 'Ghost',
  dragon: 'Dragon', dark: 'Dark', steel: 'Steel', fairy: 'Fairy', stellar: 'Stellar',
};

/** "fire" → "Fire". */
export const typeName = (type) => TYPE_NAMES[type] ?? null;

/** Nome do golpe no Showdown. Os Z genéricos vêm da PokéAPI como "inferno-overdrive--physical". */
export function moveName(gen, slug, type = null) {
  if (!slug) return null;
  const base = slug.split('--')[0];
  // Hidden Power tem um golpe por tipo nos dados do Showdown.
  if (base === 'hidden-power' && type) return gen.moves.get(`hiddenpower${type}`)?.name ?? 'Hidden Power';
  return remembered(gen, `move:${base}`, () => gen.moves.get(toShowdownId(base))?.name ?? null);
}

/** Nome do item no Showdown; null sem item ou se a geração não o tem. */
export const itemName = (gen, slug) => (slug ? remembered(gen, `item:${slug}`, () => gen.items.get(toShowdownId(slug))?.name ?? null) : null);

/** Nome da habilidade no Showdown; null sem habilidade ou se a geração não a tem. */
export const abilityName = (gen, slug) => (slug ? remembered(gen, `ability:${slug}`, () => gen.abilities.get(toShowdownId(slug))?.name ?? null) : null);

/** Nome da natureza no Showdown ("adamant" → "Adamant"); null se não existe. */
export const natureName = (gen, slug) => (slug ? remembered(gen, `nature:${slug}`, () => gen.natures.get(toShowdownId(slug))?.name ?? null) : null);

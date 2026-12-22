// Lista do jogo mais recente para o mais antigo; o acordeão mostra na ordem cronológica (a lista ao contrário).
const VERSION_GROUPS = [
  { key: 'legends-za', label: 'Legends: Z-A', versions: ['legends-za'] },
  {
    key: 'indigo-disk',
    label: 'Scarlet & Violet · Indigo Disk',
    versions: ['the-indigo-disk-scarlet', 'the-indigo-disk-violet'],
    versionLabels: ['Scarlet', 'Violet'],
  },
  {
    key: 'teal-mask',
    label: 'Scarlet & Violet · Teal Mask',
    versions: ['the-teal-mask-scarlet', 'the-teal-mask-violet'],
    versionLabels: ['Scarlet', 'Violet'],
  },
  { key: 'scarlet-violet', label: 'Scarlet & Violet', versions: ['scarlet', 'violet'] },
  { key: 'legends-arceus', label: 'Legends: Arceus', versions: ['legends-arceus'] },
  { key: 'bdsp', label: 'Brilliant Diamond & Shining Pearl', versions: ['brilliant-diamond', 'shining-pearl'] },
  {
    key: 'crown-tundra',
    label: 'Sword & Shield · Crown Tundra',
    versions: ['the-crown-tundra-sword', 'the-crown-tundra-shield'],
    versionLabels: ['Sword', 'Shield'],
  },
  {
    key: 'isle-of-armor',
    label: 'Sword & Shield · Isle of Armor',
    versions: ['the-isle-of-armor-sword', 'the-isle-of-armor-shield'],
    versionLabels: ['Sword', 'Shield'],
  },
  { key: 'sword-shield', label: 'Sword & Shield', versions: ['sword', 'shield'] },
  { key: 'lets-go', label: "Let's Go Pikachu & Eevee", versions: ['lets-go-pikachu', 'lets-go-eevee'] },
  { key: 'usum', label: 'Ultra Sun & Ultra Moon', versions: ['ultra-sun', 'ultra-moon'] },
  { key: 'sun-moon', label: 'Sun & Moon', versions: ['sun', 'moon'] },
  { key: 'oras', label: 'Omega Ruby & Alpha Sapphire', versions: ['omega-ruby', 'alpha-sapphire'] },
  { key: 'x-y', label: 'X & Y', versions: ['x', 'y'] },
  { key: 'b2w2', label: 'Black 2 & White 2', versions: ['black-2', 'white-2'] },
  { key: 'black-white', label: 'Black & White', versions: ['black', 'white'] },
  { key: 'hgss', label: 'HeartGold & SoulSilver', versions: ['heartgold', 'soulsilver'] },
  { key: 'platinum', label: 'Platinum', versions: ['platinum'] },
  { key: 'diamond-pearl', label: 'Diamond & Pearl', versions: ['diamond', 'pearl'] },
  { key: 'frlg', label: 'FireRed & LeafGreen', versions: ['firered', 'leafgreen'] },
  { key: 'xd', label: 'XD: Gale of Darkness', versions: ['xd'] },
  { key: 'colosseum', label: 'Colosseum', versions: ['colosseum'] },
  { key: 'emerald', label: 'Emerald', versions: ['emerald'] },
  { key: 'ruby-sapphire', label: 'Ruby & Sapphire', versions: ['ruby', 'sapphire'] },
  { key: 'crystal', label: 'Crystal', versions: ['crystal'] },
  { key: 'gold-silver', label: 'Gold & Silver', versions: ['gold', 'silver'] },
  { key: 'yellow', label: 'Yellow', versions: ['yellow'] },
  { key: 'red-blue', label: 'Red & Blue', versions: ['red', 'blue'] },
  {
    key: 'rgb-japan',
    label: 'Red, Green & Blue (JP)',
    versions: ['red-japan', 'green-japan', 'blue-japan'],
    versionLabels: ['Red JP', 'Green JP', 'Blue JP'],
  },
];

const VERSION_LOOKUP = new Map(
  VERSION_GROUPS.flatMap((group, order) => {
    const names = group.versionLabels ?? group.label.split(' & ');
    return group.versions.map((version, i) => [
      version,
      { ...group, order, versionLabel: names.length === group.versions.length ? names[i] : group.label },
    ]);
  }),
);

const METHOD_LABELS = {
  walk: 'Andando',
  overworld: 'Visível no mapa',
  'max-raid': 'Max Raid',
  surf: 'Surf',
  'old-rod': 'Vara velha',
  'good-rod': 'Vara boa',
  'super-rod': 'Super vara',
  'rock-smash': 'Rock Smash',
  headbutt: 'Headbutt',
  'dark-grass': 'Grama escura',
  'grass-spots': 'Grama balançando',
  'cave-spots': 'Poeira na caverna',
  'bridge-spots': 'Sombra na ponte',
  'surf-spots': 'Água borbulhando',
  'super-rod-spots': 'Água ondulando',
  'rough-terrain': 'Terreno acidentado',
  'roaming-grass': 'Errante (grama)',
  'roaming-water': 'Errante (água)',
  'sos-encounter': 'Chamada SOS',
  sos: 'Chamada SOS',
  'island-scan': 'Island Scan',
  'npc-trade': 'Troca com NPC',
  gift: 'Presente',
  'gift-egg': 'Ovo de presente',
  'only-one': 'Encontro único',
  seaweed: 'Algas',
};

const titleCase = (slug) =>
  slug.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');

const formatLocationName = (areaName) => titleCase(areaName.replace(/-area$/, ''));

const methodLabel = (method) => METHOD_LABELS[method] ?? titleCase(method);

// Cores das etiquetas de chance (Garantido, Comum, ...), nos encontros e nos itens segurados.
export const RARITY_STYLES = {
  guaranteed: 'bg-ink text-bg border-ink',
  common: 'bg-accent/15 text-accent-text border-accent/30',
  uncommon: 'bg-secondary-icon/20 text-muted border-secondary-icon/40',
  rare: 'bg-danger/10 text-danger border-danger/25',
  'very-rare': 'bg-danger/20 font-bold text-danger border-danger/50',
};

export function rarityOf(chance) {
  if (chance >= 100) return { label: 'Garantido', tone: 'guaranteed' };
  if (chance >= 40) return { label: 'Comum', tone: 'common' };
  if (chance >= 15) return { label: 'Incomum', tone: 'uncommon' };
  if (chance >= 5) return { label: 'Raro', tone: 'rare' };
  return { label: 'Muito raro', tone: 'very-rare' };
}

function resolveVersion(versionName) {
  return VERSION_LOOKUP.get(versionName) ?? {
    key: versionName,
    label: titleCase(versionName),
    versions: [versionName],
    order: VERSION_GROUPS.length,
    versionLabel: titleCase(versionName),
  };
}

function createLocation(areaName) {
  return {
    id: areaName,
    name: formatLocationName(areaName),
    versions: new Set(),
    methods: new Map(),
    minLevel: Infinity,
    maxLevel: -Infinity,
  };
}

function finalizeLocation(location, group) {
  const { minLevel, maxLevel } = location;
  const exclusive = location.versions.size < group.versions.length;

  return {
    id: location.id,
    name: location.name,
    levelRange: Number.isFinite(minLevel)
      ? minLevel === maxLevel ? `Nv. ${minLevel}` : `Nv. ${minLevel}–${maxLevel}`
      : null,
    exclusiveTo: exclusive ? [...location.versions].map((v) => resolveVersion(v).versionLabel) : null,
    methods: [...location.methods]
      .map(([name, chance]) => ({ name, label: methodLabel(name), chance, rarity: rarityOf(chance) }))
      .sort((a, b) => b.chance - a.chance),
  };
}

/**
 * Agrupa a resposta de /pokemon/{id}/encounters por par de jogos.
 * As chances do mesmo método são somadas por versão (cada slot de encontro conta)
 * e, entre versões do mesmo par, fica a maior.
 */
const chronological = (order) => (order >= VERSION_GROUPS.length ? Number.MAX_SAFE_INTEGER : VERSION_GROUPS.length - order);

export function groupEncountersByVersion(encounters) {
  const groups = new Map();

  for (const { location_area: area, version_details: versionDetails } of encounters) {
    for (const { version, encounter_details: details } of versionDetails) {
      const meta = resolveVersion(version.name);
      if (!groups.has(meta.key)) groups.set(meta.key, { ...meta, locations: new Map() });
      const group = groups.get(meta.key);

      if (!group.locations.has(area.name)) group.locations.set(area.name, createLocation(area.name));
      const location = group.locations.get(area.name);
      location.versions.add(version.name);

      const chanceByMethod = new Map();
      for (const detail of details) {
        location.minLevel = Math.min(location.minLevel, detail.min_level);
        location.maxLevel = Math.max(location.maxLevel, detail.max_level);
        const method = detail.method.name;
        chanceByMethod.set(method, (chanceByMethod.get(method) ?? 0) + detail.chance);
      }
      for (const [method, chance] of chanceByMethod) {
        location.methods.set(method, Math.min(100, Math.max(location.methods.get(method) ?? 0, chance)));
      }
    }
  }

  return [...groups.values()]
    // Cronológica: do mais antigo ao mais recente; versões desconhecidas (order = VERSION_GROUPS.length) no fim.
    .sort((a, b) => chronological(a.order) - chronological(b.order))
    .map((group) => ({
      key: group.key,
      label: group.label,
      locations: [...group.locations.values()]
        .map((location) => finalizeLocation(location, group))
        .sort((a, b) => a.name.localeCompare(b.name)),
    }));
}

// Formas que só existem em batalha: não aparecem soltas no mapa. A PokéAPI repete nelas o item da forma base
// (Mega Absol "segurando" Life Orb em ORAS), então elas ficam de fora.
const BATTLE_ONLY_FORM = /-(mega(-[xyz])?|primal|gmax|eternamax|totem(-[a-z]+)?)$/;

const idFromUrl = (url) => Number(url?.match(/\/(\d+)\/?$/)?.[1]);

/**
 * Agrupa o `held_by_pokemon` de um item da PokéAPI por par de jogos, como os encontros: do mais antigo ao mais
 * recente. Em cada jogo, os Pokémon selvagens que seguram o item, com a maior chance entre as versões e, quando só
 * uma versão do par tem, "Só em ...". Formas de batalha (Mega, Gigantamax, Primal, Totem) ficam de fora.
 * `wildByVersion` ({ versão: [ids] }, public/data/wild-by-version.json) tira quem não aparece selvagem na versão: a
 * PokéAPI dá o item em quase todos os jogos da espécie. Versões sem encontros na PokéAPI (Scarlet/Violet...) não são
 * filtradas.
 */
export function groupHeldByVersion(heldByPokemon, wildByVersion = null) {
  const wild = new Map(Object.entries(wildByVersion ?? {}).map(([version, ids]) => [version, new Set(ids)]));
  const groups = new Map();
  for (const { pokemon, version_details: details } of heldByPokemon ?? []) {
    if (BATTLE_ONLY_FORM.test(pokemon.name)) continue;
    const id = idFromUrl(pokemon.url);
    for (const { rarity, version } of details) {
      if (wild.has(version.name) && !wild.get(version.name).has(id)) continue;
      const meta = resolveVersion(version.name);
      if (!groups.has(meta.key)) groups.set(meta.key, { ...meta, holders: new Map() });
      const group = groups.get(meta.key);
      const holder = group.holders.get(pokemon.name) ?? { name: pokemon.name, id, chance: 0, versions: new Set() };
      holder.chance = Math.max(holder.chance, rarity);
      holder.versions.add(version.name);
      group.holders.set(pokemon.name, holder);
    }
  }
  return [...groups.values()]
    .sort((a, b) => chronological(a.order) - chronological(b.order))
    .map((group) => ({
      key: group.key,
      label: group.label,
      holders: [...group.holders.values()]
        .map(({ versions, chance, ...holder }) => ({
          ...holder,
          chance,
          rarity: rarityOf(chance),
          exclusiveTo: versions.size < group.versions.length ? [...versions].map((v) => resolveVersion(v).versionLabel) : null,
        }))
        .sort((a, b) => b.chance - a.chance || a.name.localeCompare(b.name)),
    }));
}

/**
 * Junta aos jogos dos encontros os itens que o Pokémon selvagem segura (`held_items` do /pokemon da PokéAPI): em cada
 * jogo, `heldItems` com a maior chance entre as versões e, quando só uma versão do par tem, "Só em ...". Só nos jogos
 * com local de encontro: a PokéAPI dá o item em quase todos os jogos da espécie, também nos que ela não aparece
 * selvagem (a Dragon Scale do Dratini em Emerald).
 */
export function withHeldItems(groups, heldItems) {
  const byGroup = new Map();
  for (const { item, version_details: details } of heldItems ?? []) {
    for (const { rarity, version } of details) {
      const meta = resolveVersion(version.name);
      if (!byGroup.has(meta.key)) byGroup.set(meta.key, { ...meta, items: new Map() });
      const group = byGroup.get(meta.key);
      const held = group.items.get(item.name) ?? { name: item.name, chance: 0, versions: new Set() };
      held.chance = Math.max(held.chance, rarity);
      held.versions.add(version.name);
      group.items.set(item.name, held);
    }
  }
  const itemsOf = (meta) => [...meta.items.values()]
    .map(({ versions, chance, name }) => ({
      name,
      chance,
      rarity: rarityOf(chance),
      exclusiveTo: versions.size < meta.versions.length ? [...versions].map((v) => resolveVersion(v).versionLabel) : null,
    }))
    .sort((a, b) => b.chance - a.chance || a.name.localeCompare(b.name));

  return groups.map((group) => {
    const meta = byGroup.get(group.key);
    return { ...group, heldItems: meta ? itemsOf(meta) : [] };
  });
}

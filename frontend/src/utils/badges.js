// Insígnia de ginásio (badge_name da Liga) → arquivo em public/sprites/insignias, a numeração dos sprites da
// PokéAPI (sprites/badges). Fora da lista, o nome segue só escrito.
const BADGE_FILES = {
  'Boulder Badge': 1, 'Cascade Badge': 2, 'Thunder Badge': 3, 'Rainbow Badge': 4, 'Soul Badge': 5,
  'Marsh Badge': 6, 'Volcano Badge': 7, 'Earth Badge': 8,
  'Zephyr Badge': 9, 'Hive Badge': 10, 'Plain Badge': 11, 'Fog Badge': 12, 'Storm Badge': 13,
  'Mineral Badge': 14, 'Glacier Badge': 15, 'Rising Badge': 16,
  'Stone Badge': 17, 'Knuckle Badge': 18, 'Dynamo Badge': 19, 'Heat Badge': 20, 'Balance Badge': 21,
  'Feather Badge': 22, 'Mind Badge': 23, 'Rain Badge': 24,
  'Coal Badge': 25, 'Forest Badge': 26, 'Cobble Badge': 27, 'Fen Badge': 28, 'Relic Badge': 29,
  'Mine Badge': 30, 'Icicle Badge': 31, 'Beacon Badge': 32,
  'Trio Badge': 33, 'Basic Badge': 34, 'Insect Badge': 35, 'Bolt Badge': 36, 'Quake Badge': 37,
  'Jet Badge': 38, 'Freeze Badge': 39, 'Legend Badge': 40, 'Toxic Badge': 41, 'Wave Badge': 42,
  'Bug Badge': 43, 'Cliff Badge': 44, 'Rumble Badge': 45, 'Plant Badge': 46, 'Voltage Badge': 47,
  'Fairy Badge': 48, 'Psychic Badge': 49, 'Iceberg Badge': 50,
  // Galar (Sword/Shield).
  'Grass Badge': 51, 'Water Badge': 52, 'Fire Badge': 53, 'Fighting Badge': 54, 'Ghost Badge': 55,
  'Fairy Badge (Galar)': 56, 'Rock Badge': 57, 'Ice Badge': 58, 'Dark Badge': 59, 'Dragon Badge': 60,
  // Paldea (Scarlet/Violet).
  'Bug Badge (Paldea)': 70, 'Grass Badge (Paldea)': 71, 'Electric Badge': 72, 'Water Badge (Paldea)': 73,
  'Normal Badge': 74, 'Ghost Badge (Paldea)': 75, 'Psychic Badge (Paldea)': 76, 'Ice Badge (Paldea)': 77,
};

/** URL da insígnia ou null. O mesmo nome pode ser outra insígnia em outra região ("Water Badge" em Galar e Paldea). */
export function badgeSpriteUrl(name, region) {
  if (!name) return null;
  const file = BADGE_FILES[`${name} (${region})`] ?? BADGE_FILES[name];
  return file ? `/sprites/insignias/${file}.png` : null;
}

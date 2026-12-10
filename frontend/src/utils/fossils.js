// Números da Pokédex nacional dos Pokémon revividos de fósseis e das suas evoluções. A PokéAPI não marca fósseis,
// então a lista fica fixa aqui, como as raridades (utils/rarity.js).
const FOSSILS = new Set([
  138, 139, 140, 141, 142, // Omanyte, Omastar, Kabuto, Kabutops, Aerodactyl
  345, 346, 347, 348, // Lileep, Cradily, Anorith, Armaldo
  408, 409, 410, 411, // Cranidos, Rampardos, Shieldon, Bastiodon
  564, 565, 566, 567, // Tirtouga, Carracosta, Archen, Archeops
  696, 697, 698, 699, // Tyrunt, Tyrantrum, Amaura, Aurorus
  880, 881, 882, 883, // Dracozolt, Arctozolt, Dracovish, Arctovish
]);

/** Se a espécie vem de um fóssil (ou evolui de uma que vem). As formas valem pela espécie. */
export const isFossil = (dexNumber) => FOSSILS.has(dexNumber);

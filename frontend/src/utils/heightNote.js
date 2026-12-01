// Formatos corporais da PokéAPI (pokemon-species.shape.name) em que a "altura" da Pokédex é o comprimento do corpo.
// Conferidos na API: Ekans, Onix e Rayquaza são squiggle; Arcanine, Bulbasaur, Venusaur e Pikachu, quadruped;
// Rhydon e Charizard, upright. A regra decide a escala da silhueta e a nota abaixo dela, na ficha.
const LENGTH_SHAPES = new Set(['squiggle', 'quadruped']);

/** Se a medida oficial desse formato corporal é o comprimento do corpo (e não a altura em pé). */
export const isLengthMeasured = (shapeName) => LENGTH_SHAPES.has(shapeName);

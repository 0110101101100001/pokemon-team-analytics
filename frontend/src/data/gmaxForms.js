// Formas Gigantamax da PokéAPI (ids 10195–10228): o id da forma (para o sprite), a variedade base que a Pokédex lista e
// a altura da forma em decímetros, como a PokéAPI dá. Tipos, atributos e habilidades são os da forma base.
import { gmaxMoveFor } from './gmaxMoves';
import { createTextMatcher } from '../utils/textMatch';

const form = (base, id, height) => ({ name: `${base}-gmax`, base, id, height });

const FORMS = [
  form('venusaur', 10195, 240),
  form('charizard', 10196, 280),
  form('blastoise', 10197, 250),
  form('butterfree', 10198, 170),
  form('pikachu', 10199, 210),
  form('meowth', 10200, 330),
  form('machamp', 10201, 250),
  form('gengar', 10202, 200),
  form('kingler', 10203, 190),
  form('lapras', 10204, 240),
  form('eevee', 10205, 180),
  form('snorlax', 10206, 350),
  form('garbodor', 10207, 210),
  form('melmetal', 10208, 250),
  form('rillaboom', 10209, 280),
  form('cinderace', 10210, 270),
  form('inteleon', 10211, 400),
  form('corviknight', 10212, 140),
  form('orbeetle', 10213, 140),
  form('drednaw', 10214, 240),
  form('coalossal', 10215, 420),
  form('flapple', 10216, 240),
  form('appletun', 10217, 240),
  form('sandaconda', 10218, 220),
  form('toxtricity-amped', 10219, 240),
  form('toxtricity-low-key', 10228, 240),
  form('centiskorch', 10220, 750),
  form('hatterene', 10221, 260),
  form('grimmsnarl', 10222, 320),
  form('alcremie', 10223, 300),
  form('copperajah', 10224, 230),
  form('duraludon', 10225, 430),
  form('urshifu-single-strike', 10226, 290),
  form('urshifu-rapid-strike', 10227, 260),
];

/** As formas Gigantamax, cada uma com o seu golpe G-Max (`move`). */
export const GMAX_FORMS = FORMS.map((entry) => ({ ...entry, move: gmaxMoveFor(entry.name) }));

/** Filtra por texto: nome da forma, da forma base ou do golpe G-Max (busca de utils/textMatch.js). */
export function filterGmaxForms(forms, term) {
  const matches = createTextMatcher(term);
  return forms.filter((entry) => matches(entry.name, entry.base, entry.move?.name ?? ''));
}

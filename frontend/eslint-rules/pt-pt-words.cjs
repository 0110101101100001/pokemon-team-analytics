/*
  Marcas de português europeu que não podem aparecer no texto do projeto (tela, comentários, traduções): todo texto em
  português é pt-BR. Cada entrada é [expressão, sugestão em pt-BR]. Lido pela regra no-pt-pt (lint) e pelo teste dos
  JSON de tradução.

  As palavras entram inteiras (\b não funciona com acento em JS, então as bordas são feitas à mão em `wordPattern`).
  Ficam de fora termos que também são pt-BR (guardar, a seguir, consigo, exceção, utilizar, apanhar, descarregar) para a regra não dar alarme falso.
*/
const WORDS = [
  ['equipas?', 'time(s)'],
  ['ecrãs?', 'tela(s)'],
  ['ficheiros?', 'arquivo(s)'],
  ['utilizador(?:es|as?)?', 'usuário(s)'],
  ['utentes?', 'usuário(s)'],
  ['telemóve(?:l|is)', 'celular(es)'],
  ['registos?', 'registro(s)'],
  ['registar|registad[oa]s?|registe', 'registrar'],
  ['partilh(?:ar|a|e|ado|ada|as)', 'compartilhar'],
  ['grelhas?', 'grade(s)'],
  ['secç(?:ão|ões)', 'seção/seções'],
  ['factos?', 'fato(s)'],
  ['contactos?|contactar', 'contato/contatar'],
  ['aceder|acede[mr]?', 'acessar'],
  ['connosco', 'conosco'],
  ['sítio web|sítios web', 'site'],
  ['planeamento', 'planejamento'],
  ['dezasseis|dezassete|dezanove', 'dezesseis/dezessete/dezenove'],
  // Grafias anteriores ao acordo, que o Brasil também abandonou ou nunca usou.
  ['actua(?:l|is|lizar|lizado|lizada|lmente)', 'atual…'],
  ['acç(?:ão|ões)', 'ação/ações'],
  ['direcç(?:ão|ões)', 'direção'],
  ['selecç(?:ão|ões)', 'seleção'],
  ['colecç(?:ão|ões)', 'coleção'],
  ['protecç(?:ão|ões)', 'proteção'],
  ['reacç(?:ão|ões)', 'reação'],
  ['óptim[oa]s?', 'ótimo'],
  ['objectiv[oa]s?', 'objetivo'],
  ['exact[oa]s?|exactamente', 'exato'],
  ['efectiv[oa]s?|efectivamente', 'efetivo'],
  ['eléctric[oa]s?', 'elétrico'],
  ['electrónic[oa]s?', 'eletrônico'],
  // Grafias pós-acordo só de Portugal (o Brasil manteve a consoante).
  ['receç(?:ão|ões)', 'recepção'],
  ['perceç(?:ão|ões)', 'percepção'],
  ['deteç(?:ão|ões)|detetar|detetad[oa]', 'detecção/detectar'],
  ['aspetos?', 'aspecto(s)'],
  ['respetiv[oa]s?|respetivamente', 'respectivo'],
  ['excecional', 'excepcional'],
  // Acento agudo de Portugal onde o Brasil usa circunflexo.
  ['géner[oa]s?', 'gênero'],
  ['anónim[oa]s?', 'anônimo'],
  ['económic[oa]s?', 'econômico'],
  ['fenómen[oa]s?', 'fenômeno'],
  ['prémios?', 'prêmio'],
  ['bebés', 'bebês'],
  ['bebé', 'bebê'],
  ['ténue', 'tênue'],
  ['cómod[oa]s?', 'cômodo'],
  ['académic[oa]s?', 'acadêmico'],
  ['quilómetros?', 'quilômetro'],
  ['sinónim[oa]s?', 'sinônimo'],
  ['eletrónic[oa]s?', 'eletrônico'],
  ['tónic[oa]s?', 'tônico'],
];

// Construções: "está a carregar" (pt-BR: carregando), "num/numa" (pt-BR deste projeto: em um/em uma),
// "carregue em" no sentido de clicar.
const PHRASES = [
  ['(?:estou|estás|está|estamos|estão|esteja|fica|ficam|continua|continuam|anda|andam)\\s+a\\s+[a-zà-ú]+(?:ar|er|ir)', 'gerúndio (está carregando)'],
  ['^\\s*a\\s+(?:carregar|processar|gerar|calcular|procurar|copiar|enviar|salvar|abrir|buscar|verificar|ler)\\b', 'gerúndio (Carregando...)'],
  ['(?:num|numa|nuns|numas)\\s+[a-zà-ú]+', 'em um / em uma'],
  ['carreg(?:ue|a|ar)\\s+(?:em|no|na|nos|nas)', 'clique em / toque em'],
];

const LETTER = 'a-zà-öø-ÿA-ZÀ-ÖØ-ß';
const wordPattern = (source) => new RegExp(`(?<![${LETTER}])(?:${source})(?![${LETTER}])`, 'iu');

const RULES = [...WORDS, ...PHRASES].map(([source, suggestion]) => ({ pattern: wordPattern(source), suggestion }));

/** O primeiro trecho de pt-PT no texto: { match, suggestion }, ou null. */
function findPtPt(text) {
  if (!text || !/[a-zà-ú]/i.test(text)) return null;
  for (const { pattern, suggestion } of RULES) {
    const found = text.match(pattern);
    if (found) return { match: found[0], suggestion };
  }
  return null;
}

module.exports = { findPtPt };

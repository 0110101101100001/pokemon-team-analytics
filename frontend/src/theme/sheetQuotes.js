// As falas da ficha nos temas que têm uma lista, pela espécie. Só a ficha as usa, então ficam fora do pacote inicial.

/*
  No tema do Nickit (./petrova), Devoradores de Estrelas: o Rocky (rocha com cinco pernas e carapaça), o Astrófago que come o
  Sol e os besouros John, Paul, George e Ringo que levam os dados para casa. As da Taumoeba, que entregam a história, ficam
  de fora.
*/
const PETROVA_QUOTES = {
  // Os dois são o Rocky: a rocha nas costas e o jeito de falar.
  dwebble: 'Fist my bump, amigo Grace.',
  crustle: 'Amaze! Amaze! Amaze! Rocky conserta, Grace faz ciência.',
  solgaleo: 'O Sol está esfriando. Culpa do Astrófago.',
  necrozma: 'Nem o Astrófago come tanta luz.',
  vikavolt: 'John, Paul, George e Ringo levam os dados para casa.',
  // O Ryland Grace: professor de escola que virou astronauta, e que acorda na nave sem memória.
  nickit: 'Eu dou aula de ciências! Não sou astronauta!',
  thievul: 'Acordou em uma nave e não lembra nem o próprio nome.',
  solrock: 'Sol doente, pergunta?',
  roggenrola: 'Rocha com pernas. Amigo, pergunta?',
  umbreon: 'No escuro, só o infravermelho acha.',
};

// No tema do Mr. Rime (./whiteNights): a noite que não escurece, o quarto do Sonhador e o palco. Só a Primeira Noite.
const NIGHTS_QUOTES = {
  'mr-rime': 'Primeiro o número de dança. Depois, duzentos graus abaixo de zero.',
  'mr-mime': 'Apoiado na grade do canal. Só ele vê a grade.',
  'mime-jr': 'Já aprendeu o passo. Falta o bigode.',
};

// No tema do Chandelure (./underground): o homem do subsolo comenta, com inveja. Só a Parte I.
const UNDERGROUND_QUOTES = {
  chandelure: 'Um lustre no porão. Ele reclama da luz.',
  'chandelure-mega': 'Um dos eu(s) falava demais. Adeus.', // "Eu(s)", do Sid
  lampent: 'Ronda hospitais. Ele não vai a nenhum, por despeito.',
  litwick: 'Mostra o caminho. É sempre para baixo.',
  weezing: 'Deve ser o fígado. Ele não vai ao médico.',
  gengar: 'Ri baixinho, bem debaixo da fresta.',
};
// Duas vezes dois: a fala de quem tem fraqueza 4× e não tem uma própria.
const FOUR_TIMES = [
  'Duas vezes dois são quatro. Que insolência.',
  'Fraqueza de duas vezes dois. Cinco seria mais simpático.',
  'Dois, vezes dois, outra vez. O muro ganhou.',
];

// No tema da Eevee (./coffee): os clientes do café. Só a premissa do livro.
const COFFEE_QUOTES = {
  eevee: 'Oito futuros possíveis. Uma xícara só.',
  vaporeon: 'Cuida da água. Às vezes, é a água.',
  jolteon: 'Café? Melhor não servir.',
  flareon: 'Na mesa dele o café não esfria.',
  espeon: 'Evoluiu de dia, no primeiro café.',
  umbreon: 'Evoluiu de noite. Foi o último café.',
  leafeon: 'Perguntou se tem chá.',
  glaceon: 'Pediu gelado. A regra não se aplica.',
  sylveon: 'Estica o laço e alcança o açúcar.',
  celebi: 'Voltou no tempo. O presente continuou igual.',
  dialga: 'Atrasou os três relógios e pediu a conta.',
  sinistea: 'Nasceu de um chá que esfriou.',
  slowpoke: 'Ainda escolhendo. O café já esfriou.',
};

// No tema do Serperior (./force): o Qui-Gon comenta. As três do fim são de Duna.
const FORCE_QUOTES = {
  serperior: 'Medita no meio do duelo. A barreira de laser que espere.', // Qui-Gon, sabre verde
  // A linha do Empoleon é o Obi-Wan, sabre azul.
  piplup: 'Padawan orgulhoso. Tem um mau pressentimento sobre isto.',
  prinplup: 'Treina o Chimchar porque prometeu ao Serperior.',
  empoleon: 'Acabou, Infernape. Eu estou no terreno alto.',
  // A do Infernape vai do Anakin ao Darth Vader, sabre vermelho.
  chimchar: 'Nove anos e já pilota. O Conselho achou velho demais.',
  monferno: 'Não gosta de areia. É áspera e entra em todo lugar.',
  infernape: 'O Empoleon nunca contou o que aconteceu com o seu pai.',
  beautifly: 'Bela capa, belo sorriso. Leia o acordo duas vezes.', // Lando Calrissian; a Pokédex diz que ele é bonito e agressivo
  snivy: 'Ainda é Padawan e já olha de cima.',
  porygon: 'Não é este o droide que você procura.',
  steelix: 'Sinal de verme. Ande sem ritmo.',
  orthworm: 'Verme do deserto. Falta só quem monte nele.',
  cacturne: 'Cruza o deserto à noite. Sem ritmo, por garantia.',
};

// No tema do Mimikyu (./horror): cada fala é um filme de terror, sempre pela premissa.
const HORROR_QUOTES = {
  mimikyu: 'Por baixo do pano pode ser qualquer um.', // Pânico
  // O Pikachu, que o Mimikyu imita, e os parecidos com ele.
  pikachu: 'Tem alguém lá fora com a cara dele.', // Nós
  plusle: 'Venha brincar com a gente.', // As gêmeas de O Iluminado; o Minun completa
  minun: 'Para todo o sempre.', // O Iluminado
  pachirisu: 'Acharam a câmera na floresta. Ele, não.', // A Bruxa de Blair
  emolga: 'Plana até a janela e espera o convite para entrar.', // Deixa Ela Entrar
  dedenne: 'O bigode captou uma ligação: sete dias.', // O Chamado
  togedemaru: 'Cheio de espinhos. Quem abriu a caixa?', // Hellraiser
  morpeko: 'Não dê comida depois da meia-noite. Nem deixe com fome.', // Gremlins
  pawmi: 'Vem andando devagar. Não para nunca.', // Corrente do Mal
  pawmo: 'A serra é elétrica. Ele é a tomada.', // O Massacre da Serra Elétrica
  pawmot: 'Reanima quem caiu. O laboratório quer saber como.', // Re-Animator
};

// Nos temas de datas, só o Pokémon do tema e a linha evolutiva dele têm fala; no Natal, também o Eiscue e o Iron Bundle.
const SUMMER_QUOTES = {
  wailmer: 'Guarda água do mar e espirra em quem passa. Leve toalha.',
  wailord: 'Entrou na água e a maré subiu.',
};

const VALENTINE_QUOTES = {
  tandemaus: 'Dividem tudo, até a última mordida.',
  maushold: 'Era um jantar a dois. Vieram as crianças.',
};

const CHRISTMAS_QUOTES = {
  delibird: 'Tem presente para todo mundo. Um ou outro explode.', // O golpe Present
  eiscue: 'Mantém a cabeça fria até na ceia em família.',
  'eiscue-noice': 'O gelo derreteu. Culpa do pisca-pisca.',
  'iron-bundle': 'Já está entregando os presentes do Natal que vem.', // O Delibird do futuro
};

const EASTER_QUOTES = {
  scorbunny: 'Correu o quintal inteiro e achou os ovos antes de todo mundo.',
  raboot: 'Diz que passou da idade de caçar ovos. Já achou três.',
  cinderace: 'Chutou o ovo de chocolate. Chegou derretido.',
};

const JUNE_QUOTES = {
  milcery: 'Ainda falta bater o creme, e a quermesse já começou.',
  alcremie: 'Passou na barraca de doces e quase foi vendida.',
};

// No tema do Haxorus (./berserk): o Espadachim Negro comenta. Muitas falas lembram alguém da história, sem contar o que acontece.
// Os dragões e cavaleiros vêm também de Dark Souls e War Thunder.
const BERSERK_QUOTES = {
  axew: 'Presa quebrada, como a espada de quem está começando.', // Dark Souls, o punho da espada quebrada
  fraxure: 'Afia as presas depois de cada luta. Só faltou sentar na fogueira.', // Dark Souls
  haxorus: 'A espada se chama Matadora de Dragões. Ele levou para o lado pessoal.',
  falinks: 'Seis contra um? Já enfrentei cem.', // a luta contra os cem homens
  talonflame: 'Falcão no céu. Todo mundo olha para cima.', // o Bando do Falcão
  kingambit: 'A armadura não cansa. Quem está dentro, sim.', // a armadura do Berserker
  // Dark Souls
  armarouge: 'Cavaleiro que ergue os braços para o sol. Boa companhia.', // Solaire
  ceruledge: 'Voltou do Abismo com a armadura diferente.', // Artorias
  salamence: 'Passou voando e a ponte inteira pegou fogo.', // o dragão da ponte do Burgo
  goodra: 'Dragão sem escamas. Não toque no assunto.', // Seath
  // War Thunder
  archaludon: 'O manual dele é secreto. Vazou em um fórum para ganhar uma discussão.',
  // Fallout
  golurk: 'A guerra. A guerra nunca muda.',
};

// No tema do Darkrai (./majora): o vendedor de máscaras comenta. Muitas falas lembram alguém ou alguma regra do jogo, sem contar o fim.
const MAJORA_QUOTES = {
  darkrai: 'O pesadelo dele dura uma noite. O nosso dura três dias.',
  celebi: 'Volta no tempo sem tocar uma nota. Exibido.',
  noctowl: 'Já explicou tudo. Quer que ele repita?', // a coruja que nunca encerra a conversa
  heracross: 'Veio de Hallownest. Lá, cada máscara é uma vida.', // Hollow Knight
  swampert: 'Nada como um Zora. Só falta a guitarra.', // a máscara Zora
  garganacl: 'Os Goron comem pedra. Este já vem salgado.', // a máscara Goron
  vileplume: 'Um Deku entraria nesta flor e sairia voando.', // a máscara Deku
  gogoat: 'Aceita cela e vem quando ouve a música certa.', // a Epona
  rowlet: 'Asa ele já tem. Falta a bolsa de carteiro dos Rito.', // The Wind Waker
  smeargle: 'Pinta a paisagem e sabe dizer onde ela fica.', // o Pikango, de Breath of the Wild
  'iron-bundle': 'Ele NÃO é um idiota. Só apertou o botão errado.', // o Wheatley, de Portal 2
  golem: 'Vai rolando para chegar logo. Conheço um povo assim.', // os Goron
  // O que o dev gosta: PEAK, Monster Hunter e programação.
  teddiursa: 'Bing Bong!',
  charizard: 'Fugiu para outra área. Rathalos, é você?',
  porygon: 'Hello, world!',
  porygon2: 'Funciona. Ninguém sabe por quê, então não mexa.',
  'porygon-z': 'Atualização enviada direto para produção, na sexta à noite.',
};

// No tema do Groudon (./magma): o recruta da Equipe Magma comenta. Ele torce para o Inter.
const MAGMA_QUOTES = {
  groudon: 'Vermelho e gigante. Esse já nasceu colorado.',
  kyogre: 'Azul e mora no fundo. Só podia ser gremista.',
  rayquaza: 'Desce do céu só para apitar o Gre-Nal.', // separa a briga dos dois
};

// No tema do Heracross (./starry): o audioguia do museu apresenta cada um como obra, sempre por um quadro de Van Gogh.
const STARRY_QUOTES = {
  heracross: 'A peça principal. Azul sobre azul, com um chifre no meio.',
  lunatone: 'A lua do canto direito, em tamanho natural.',
  staryu: 'Uma das onze estrelas da tela. Conte quando tiver tempo.',
  sunflora: 'Da série dos girassóis. Esta sai andando.',
  cherrim: 'Da amendoeira em flor. Só abre quando tem sol.',
  polteageist: 'Do terraço do café. Pediu a conta e ninguém trouxe.',
  komala: 'Do quarto em Arles. Dorme desde que a tinta secou.',
  munchlax: 'Comeu as batatas do quadro ao lado.', // Os Comedores de Batata
};

// No tema do Zoroark (./illusion): mentiras de 1º de abril e nomes de músicas do Lvcas, sem as letras.
const ILLUSION_QUOTES = {
  zorua: 'Não sou um Zorua. Pode perguntar para o Zoroark.',
  zoroark: 'Você abriu a ficha errada. Primeiro de abril!',
  sudowoodo: 'Jura que é árvore. Todo dia é primeiro de abril.',
  smeargle: 'Este é o de verdade. Pode confiar.',
  ekans: 'Mordeu o próprio rabo. Agora a música não acaba.', // Uroboros
  corviknight: 'Abriu o bico e virou single.', // Bico do Corvo
  wobbuffet: 'Daqui ninguém sai. São todos reféns.', // Refém, e a habilidade Shadow Tag
  slowpoke: 'E se…? A resposta vem amanhã.', // E Se?
  shuckle: 'Um ponto de vida. Abatido, mas não derrotado.', // o EP, e a habilidade Sturdy
  steelix: 'Inabalável. Já a parede atrás dele, nem tanto.', // Inabalável
  toxtricity: 'Gravou todos os instrumentos sozinho.', // como o Lvcas em Humanamente
  primeape: 'Ouviu o riff e quebrou o camarim inteiro.', // Break Stuff, do Limp Bizkit
};

/** As falas de cada tema que tem uma lista: tema → espécie → fala. */
export const THEME_QUOTES = {
  nickit: PETROVA_QUOTES,
  'mr-rime': NIGHTS_QUOTES,
  chandelure: UNDERGROUND_QUOTES,
  eevee: COFFEE_QUOTES,
  serperior: FORCE_QUOTES,
  mimikyu: HORROR_QUOTES,
  haxorus: BERSERK_QUOTES,
  darkrai: MAJORA_QUOTES,
  groudon: MAGMA_QUOTES,
  heracross: STARRY_QUOTES,
  zoroark: ILLUSION_QUOTES,
  wailord: SUMMER_QUOTES,
  maushold: VALENTINE_QUOTES,
  delibird: CHRISTMAS_QUOTES,
  scorbunny: EASTER_QUOTES,
  alcremie: JUNE_QUOTES,
};

/**
 * A fala da ficha no tema: a da forma aberta (`form`), a da espécie ou, no subsolo, a de quem tem fraqueza 4×
 * (`quadruple`), pelo nº da Pokédex.
 */
export function sheetQuoteFor(theme, species, { form, number = 0, quadruple = false } = {}) {
  const quotes = THEME_QUOTES[theme];
  const own = quotes?.[form] ?? quotes?.[species];
  if (own || theme !== 'chandelure' || !quadruple) return own;
  return FOUR_TIMES[number % FOUR_TIMES.length];
}

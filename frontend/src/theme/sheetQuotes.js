// As falas da ficha nos temas que têm uma lista, pela espécie. Só a ficha as usa, então ficam fora do pacote inicial.

/*
  No tema do Nickit (./petrova), Devoradores de Estrelas: o Rocky (rocha com cinco pernas e carapaça), o Astrófago que come o
  Sol e os besouros John, Paul, George e Ringo que levam os dados para casa. As da Taumoeba, que entregam a história, ficam
  de fora.
*/
const PETROVA_QUOTES = {
  dwebble: 'Fist my bump.',
  crustle: 'Amaze! Amaze! Amaze!',
  solgaleo: 'O Sol está esfriando. Culpa do Astrófago.',
  necrozma: 'Nem o Astrófago come tanta luz.',
  vikavolt: 'John, Paul, George e Ringo levam os dados para casa.',
  // O Ryland Grace: professor de escola que virou astronauta, e que acorda na nave sem memória.
  nickit: 'Eu dou aula de ciências! Não sou astronauta!',
  thievul: 'Acordou em uma nave e não lembra nem o próprio nome.',
  solrock: 'Sol doente, pergunta?',
  carbink: 'Não é xenonita, mas é bonita.',
  roggenrola: 'Rocha com pernas. Amigo, pergunta?',
  chatot: 'Fala em acordes. Fluente em eridiano.',
  minior: 'Caiu do lado errado da linha de Petrova.',
  beheeyem: 'Primeiro contato. Alguém anota tudo.',
  umbreon: 'No escuro, só o infravermelho acha.',
};

// No tema do Mr. Rime (./whiteNights): a noite que não escurece, o quarto do Sonhador e o palco. Só a Primeira Noite.
const NIGHTS_QUOTES = {
  'mr-rime': 'Primeiro o número de dança. Depois, duzentos graus abaixo de zero.',
  'mr-mime': 'Apoiado na grade do canal. Só ele vê a grade.',
  'mime-jr': 'Já aprendeu o passo. Falta o bigode.',
  hoothoot: 'Esperando escurecer desde maio.',
  noctowl: 'Usa máscara de dormir. Não adianta.',
  darkrai: 'Procura uma noite escura. Nesta cidade não tem.',
  lampent: 'Acendedor de lampiões. De férias: aqui não escurece.',
  lunatone: 'Chegou para o turno da noite. Não teve noite.',
  solrock: 'Fazendo hora extra.',
  hypno: 'Ninguém dorme, ninguém contrata.',
  musharna: 'Sonhador profissional.',
  spinarak: 'Mora no teto do Sonhador. Ninguém varre.',
  snorlax: 'Dorme de dia, de noite e de noite branca.',
};

// No tema do Chandelure (./underground): o homem do subsolo comenta, com inveja. Só a Parte I.
const UNDERGROUND_QUOTES = {
  chandelure: 'Um lustre no porão. Ele reclama da luz.',
  lampent: 'Ronda hospitais. Ele não vai a nenhum, por despeito.',
  litwick: 'Mostra o caminho. É sempre para baixo.',
  // A Pokédex dá uns dez anos debaixo da terra; ele tem vinte de porão, e tentou virar inseto mais de uma vez.
  nincada: 'Dez anos no subsolo e já é inseto. Ele tentou por vinte.',
  diglett: 'Ninguém sabe o que há embaixo. Ele sabe e não conta.',
  // Onde se vê um, há outros quarenta (Pokédex).
  rattata: 'Quarenta na mesma toca. Ele, quarenta anos e sozinho.',
  lickitung: 'Mostra a língua para o palácio de cristal.',
  metagross: 'Quatro cérebros, todos certos de que dois e dois são quatro.',
  stonjourner: 'Um muro de pedra. Ele não se conforma.',
  sharpedo: 'Perde um dente e nasce outro na hora. Que desperdício de dor.',
  spiritomb: 'Cento e oito ressentimentos em uma pedra. Vizinho ideal.',
  weezing: 'Deve ser o fígado. Ele não vai ao médico.',
  annihilape: 'A raiva dele transbordou. A do vizinho ainda cabe no porão.',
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
  xatu: 'Vê o passado e o futuro. Dispensa a cadeira.',
  sinistea: 'Nasceu de um chá que esfriou.',
  slowpoke: 'Ainda escolhendo. O café já esfriou.',
  spinda: 'Cada mancha é de um café diferente.',
  rotom: 'A cafeteira é ele.',
};

// No tema do Serperior (./force): o Qui-Gon comenta. As três do fim são de Duna.
const FORCE_QUOTES = {
  serperior: 'Tem a calma de quem treinou o Obi-Wan.',
  snivy: 'Ainda é Padawan e já olha de cima.',
  wailord: 'Sempre há um peixe maior. É este.',
  wishiwashi: 'Sozinho, é lanche. Em cardume, é o peixe maior.',
  chatot: 'Aprendeu a falar. Isso não o torna inteligente.',
  gallade: 'Cavaleiro de dois sabres. Saem dos cotovelos.',
  lucario: 'Sente a aura de tudo. No Templo, o nome é outro.',
  swampert: 'Reboca até navio. Tirar uma nave do pântano é fácil.',
  porygon: 'Não é este o droide que você procura.',
  ninjask: 'Venceria a corrida de pods sem o pod.',
  sudowoodo: 'Finge que é árvore. Neste pântano, quase funciona.',
  // A regra dos Sith: sempre dois. As cabeças dele não se dão bem (Pokédex).
  zweilous: 'Sempre dois. Estes nem se dão bem.',
  snorlax: 'Tem a pose de um Hutt e deve bem menos.',
  steelix: 'Sinal de verme. Ande sem ritmo.',
  orthworm: 'Verme do deserto. Falta só quem monte nele.',
  cacturne: 'Cruza o deserto à noite. Sem ritmo, por garantia.',
};

// No tema do Mimikyu (./horror): cada fala é um filme de terror, sempre pela premissa.
const HORROR_QUOTES = {
  mimikyu: 'Por baixo do pano pode ser qualquer um.', // Pânico
  zoroark: 'O principal suspeito é sempre outro.', // Pânico
  gourgeist: 'Bateu à porta na noite das bruxas. Não abra.', // Halloween
  hypno: 'Ele come sonhos. Não durma.', // A Hora do Pesadelo
  drifloon: 'Um balão na boca do bueiro? Não aceite.', // It: A Coisa
  banette: 'Brinquedo jogado fora. Voltou para procurar o dono.', // Brinquedo Assassino
  sharpedo: 'Você vai precisar de um time maior.', // Tubarão
  froslass: 'Hotel vazio, inverno inteiro. Procura-se zelador.', // O Iluminado
  rotom: 'A televisão ligou sozinha. Não responda.', // Poltergeist
  ditto: 'Um de nós não é um de nós.', // O Enigma de Outro Mundo
  parasect: 'O inseto já não está aí. Quem pensa é o cogumelo.', // Os Invasores de Corpos
  houndstone: 'Foi enterrado com carinho. Voltou.', // Cemitério Maldito
  murkrow: 'Um no fio. Dez no fio. Entre em casa.', // Os Pássaros
  beedrill: 'Não repita o nome cinco vezes no espelho.', // Candyman
  nihilego: 'Não deixe chegar perto do seu rosto.', // Alien
  audino: 'Escuta uma pedrinha a um quilômetro. Fale baixo.', // Um Lugar Silencioso
  trevenant: 'Floresta, cabana e nenhum sinal de celular.', // A Morte do Demônio
  jirachi: 'Realiza o desejo ao pé da letra. Cuidado com a letra.', // Obsessão
};

// No tema do Haxorus (./berserk): o Espadachim Negro comenta. Muitas falas lembram alguém da história, sem contar o que acontece.
const BERSERK_QUOTES = {
  haxorus: 'A espada se chama Matadora de Dragões. Ele levou para o lado pessoal.',
  registeel: 'Muito ferro e pouca conversa. Gostei dele.',
  aegislash: 'Espada que escolhe o dono. A minha só pesa.',
  tinkaton: 'Martelo maior que ela. Gente assim eu respeito.',
  machamp: 'Quatro braços e nenhuma espada. Que desperdício.',
  falinks: 'Seis contra um? Já enfrentei cem.', // a luta contra os cem homens
  corviknight: 'Preto dos pés à cabeça. Combina comigo.',
  talonflame: 'Falcão no céu. Todo mundo olha para cima.', // o Bando do Falcão
  kingambit: 'A armadura não cansa. Quem está dentro, sim.', // a armadura do Berserker
  ceruledge: 'Armadura amaldiçoada. A conta chega depois.',
  marowak: 'Cavaleiro de caveira. Só aparece para dar aviso.', // o Cavaleiro Caveira
  tauros: 'Chifre, músculo e trezentos anos de briga.', // Zodd
  exeggcute: 'Ovo com rosto. Não guarde no bolso.', // o Behelit
  floette: 'Cabe na mão, voa e não para de falar.', // Puck
  chespin: 'Castanha que fala? Já viajei com uma.', // Puck, de novo
  solrock: 'Se o sol ficar preto, não olhe. Corra.', // o Eclipse
  dusknoir: 'Vêm quando escurece. Durma com um olho aberto.',
};

// No tema do Darkrai (./majora): o vendedor de máscaras comenta. Muitas falas lembram alguém ou alguma regra do jogo, sem contar o fim.
const MAJORA_QUOTES = {
  darkrai: 'O pesadelo dele dura uma noite. O nosso dura três dias.',
  lunatone: 'Uma lua desse tamanho eu aguento.',
  solrock: 'O sol ainda volta. Mais umas duas vezes.',
  clefairy: 'Dança quando a lua chega perto. Hoje não, por favor.',
  umbreon: 'Gosta de lua cheia. Esta está cheia demais.',
  celebi: 'Volta no tempo sem tocar uma nota. Exibido.',
  dialga: 'Dono do tempo. Só preciso de mais três dias.',
  xatu: 'Viu o que vem e ficou parado. Eu também ficaria.',
  bronzong: 'Toca a cada hora cheia. Faltam poucas.',
  kricketune: 'Aprende qualquer música. Peça a que volta no tempo.', // a ocarina
  noctowl: 'Já explicou tudo. Quer que ele repita?', // a coruja que nunca encerra a conversa
  yamask: 'Traz a própria máscara. Não pergunte de quem era.',
  cubone: 'Nunca tira a dele. Isso eu respeito.',
  mimikyu: 'Fantasia de pano. Máscara boa é outra coisa.',
  phantump: 'Uma criança perdida na mata. Essa história eu conheço.', // o Skull Kid
  golem: 'Vai rolando para chegar logo. Conheço um povo assim.', // os Goron
  dustox: 'Segue qualquer luz. Hoje é a da lua.',
};

// No tema do Groudon (./magma): o recruta da Equipe Magma comenta. Ele torce para o Inter.
const MAGMA_QUOTES = {
  groudon: 'Vermelho e gigante. Esse já nasceu colorado.',
  kyogre: 'Azul e mora no fundo. Só podia ser gremista.',
  rayquaza: 'Desce do céu só para apitar o Gre-Nal.', // separa a briga dos dois
  numel: 'Pisei no pé dele ontem. Percebeu agora.',
  camerupt: 'O preferido do chefe. Dois vulcões e pavio curto.',
  mightyena: 'Todo recruta começa com um. Este já foi promovido.',
  torkoal: 'Também abre o sol. Só que mais devagar.',
  wailord: 'Ocupa muito mar. Sugiro menos mar.',
  sharpedo: 'Veste azul e torce contra. Finja que não viu.', // da Equipe Aqua
  cinderace: 'Bate bem na bola e é de fogo. O Inter já ligou.',
  shedinja: 'Quase nada encosta nele. Invicto, como o Inter de 79.',
};

// No tema do Heracross (./starry): o audioguia do museu apresenta cada um como obra. Várias lembram outro quadro de Van Gogh.
const STARRY_QUOTES = {
  heracross: 'A peça principal. Azul sobre azul, com um chifre no meio.',
  pinsir: 'Retrato do rival. A moldura já veio riscada.',
  smeargle: 'Autor de metade das paredes. Assina com o rabo.',
  lunatone: 'A lua do canto direito, em tamanho natural.',
  staryu: 'Uma das onze estrelas da tela. Conte quando tiver tempo.',
  sunflora: 'Da série dos girassóis. Esta sai andando.',
  cherrim: 'Da amendoeira em flor. Só abre quando tem sol.',
  polteageist: 'Do terraço do café. Pediu a conta e ninguém trouxe.',
  komala: 'Do quarto em Arles. Dorme desde que a tinta secou.',
  munchlax: 'Comeu as batatas do quadro ao lado.', // Os Comedores de Batata
  ditto: 'Falsificação excelente. O perito pediu demissão.',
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
};

/** A fala da ficha no tema: a da espécie ou, no subsolo, a de quem tem fraqueza 4× (`quadruple`), pelo nº da Pokédex. */
export function sheetQuoteFor(theme, species, { number = 0, quadruple = false } = {}) {
  const own = THEME_QUOTES[theme]?.[species];
  if (own || theme !== 'chandelure' || !quadruple) return own;
  return FOUR_TIMES[number % FOUR_TIMES.length];
}

// Tema de aniversário (./birthday): só a ficha usa estas falas, então ficam fora do pacote inicial.

// Falas na ficha, pela espécie: o texto, ou { text, icon } com uma imagem de public/sprites/temas/ ao lado (petals:
// as pétalas da Gracídea, desenhadas).
const SPACE = 'Espaço! Espaço! Eu tô no espaço!';
export const SHEET_QUOTES = {
  pidgey: 'I’m stupid.',
  deoxys: SPACE,
  minior: SPACE,
  celesteela: SPACE,
  rayquaza: SPACE,
  slowpoke: 'Eu NÃO sou um idiota!',
  jigglypuff: 'Poyo!',
  ditto: 'Habilidade de cópia!',
  porygon: 'Hello, world!',
  rotom: 'Já tentou desligar e ligar de novo?',
  kyurem: 'Polimerização!',
  // Portal: o bolo.
  alcremie: 'O bolo é uma mentira.',
  // Dark Souls: o Solaire.
  solrock: 'Praise the sun!',
  // Hollow Knight: a Hornet.
  vespiquen: 'Shaw!',
  // Zelda: as Cucco, com a galinha do Ocarina of Time ao lado.
  torchic: { text: 'Não bata nas galinhas.', icon: 'cucco.webp', pixel: true },
  // Fullmetal Alchemist: a troca equivalente. O Sketch some quando copia o golpe.
  smeargle: 'Para obter algo, é preciso perder algo de igual valor.',
  // Dark Souls: o Abismo, de onde nem o Artorias voltou inteiro.
  darkrai: 'Nem o Artorias voltou inteiro do Abismo.',
  // Persona 5: o Morgana mandando dormir, o cartão dos Ladrões Fantasmas e o elogio ao Joker.
  meowth: 'Já está tarde. Vamos dormir.',
  persian: 'Já está tarde. Vamos dormir.',
  meowstic: 'Já está tarde. Vamos dormir.',
  purrloin: 'Tomaremos o seu coração.',
  liepard: 'Tomaremos o seu coração.',
  zorua: 'Looking cool, Joker!',
  // Pelo número na Pokédex: o 44 do Smooth Operator (F1) e o 505 do Arctic Monkeys.
  gloom: 'Smooth Operator.',
  watchog: 'I’m going back to 505.',
  // Dark Souls: a mensagem no chão mais famosa.
  diglett: 'Tente dedo, mas buraco.',
  // Zelda: a lua do Majora's Mask, a Navi e a Grande Árvore Deku (quase).
  lunatone: 'Você tem 3 dias.',
  cutiefly: 'Ei! Escuta!',
  trevenant: 'A Grande Árvore Deku… opa, confundi.',
  // Zelda: as canções da ocarina, o Majora's Mask, o Tingle, Lon Lon, rupias, Like Like, Hestu, Kass, Ganon,
  // Octorok, Keese e os Goron.
  yamask: 'Você teve um destino terrível, não teve?',
  dialga: 'Toque a Canção do Tempo.',
  castform: 'Toque a Canção das Tempestades.',
  ponyta: 'Toque a Canção da Epona.',
  drifloon: 'Tingle, Tingle, Kooloo-Limpah!',
  miltank: 'Leite Lon Lon, direto do rancho.',
  carbink: 'Você ganhou 20 rupias!',
  swalot: 'Cuidado, ele come o escudo.',
  ludicolo: 'Shaka-shaka!',
  chatot: 'O Kass tem uma música para isso.',
  tepig: 'Um dia eu viro Ganon.',
  octillery: 'Octorok.',
  zubat: 'Keese.',
  golem: 'Irmão Goron! Quer uma rocha?',
  // Hollow Knight: a Myla cantando na mina.
  drilbur: 'Cava, cava, cava…',
  // Dark Souls.
  machamp: 'Git gud.',
  // Hollow Knight: os Senhores Louva-a-Deus e a Radiância.
  scyther: 'Os Senhores Louva-a-Deus fazem uma reverência.',
  kleavor: 'Os Senhores Louva-a-Deus fazem uma reverência.',
  volcarona: 'A luz esquecida volta a brilhar.',
  // Kirby.
  tinkaton: 'O Rei Dedede pediu o martelo de volta.',
  // Devoradores de Estrelas: o Rocky (rocha com cinco pernas e carapaça), o Astrófago que come o Sol, a Taumoeba que
  // come o Astrófago e os besouros John, Paul, George e Ringo que levam os dados para casa.
  dwebble: 'Fist my bump.',
  crustle: 'Amaze! Amaze! Amaze!',
  solgaleo: 'O Sol está esfriando. Culpa do Astrófago.',
  necrozma: 'Nem o Astrófago come tanta luz.',
  solosis: 'Come Astrófago. Salva o Sol.',
  duosion: 'Come Astrófago. Salva o Sol.',
  reuniclus: 'Come Astrófago. Salva o Sol.',
  vikavolt: 'John, Paul, George e Ringo levam os dados para casa.',
  // Monster Hunter: o Rathalos que foge para outra área e o Palico.
  charizard: 'Fugiu para outra área. Rathalos, é você?',
  espurr: 'Seu Palico está pronto para a caçada.',
  // O rugido que paralisa, o Diablos na areia, o Kirin, a carne no espeto e o Poogie.
  exploud: 'Tampa os ouvidos, é rugido de Tigrex.',
  excadrill: 'Mergulhou na areia igual um Diablos.',
  zebstrika: 'Um Kirin, só que sem o chifre.',
  tauros: 'Carne bem passada!',
  lechonk: 'Faz carinho no Poogie.',
  // Digimon: a digievolução, o Mundo Digital e os parceiros dos Digiescolhidos.
  charmander: 'Agumon digivolve para… Charmeleon?',
  seel: 'O Gomamon mandou um oi.',
  ledyba: 'Tentomon, o mais esperto do grupo.',
  oddish: 'A Palmon mandou um oi.',
  grimer: 'Pelo menos não é um Numemon.',
  crobat: 'Vamdemon mandou lembranças.',
  'porygon-z': 'Bem-vindo ao Mundo Digital.',
  // Homem-Aranha.
  spinarak: 'Com grandes poderes vêm grandes responsabilidades.',
  ariados: 'Seu amigão da vizinhança.',
  galvantula: 'Meu sentido aranha está formigando!',
  // The Last of Us: o Cordyceps, os esporos, os Vagalumes e as girafas.
  parasect: 'Cordyceps em estágio avançado.',
  amoonguss: 'Esporos no ar. Põe a máscara.',
  volbeat: 'Quando estiver perdido na escuridão, procure a luz.',
  illumise: 'Quando estiver perdido na escuridão, procure a luz.',
  girafarig: 'Ei, olha as girafas.',
  farigiraf: 'Ei, olha as girafas.',
  // R.E.P.O.: o pato em que não se deve encostar e o valor que cai a cada pancada.
  psyduck: 'Não encoste no pato.',
  gholdengo: 'Leva devagar. Se bater, o valor cai.',
  // PEAK: o Bing Bong.
  teddiursa: 'Bing Bong!',
  // Cyberpunk 2077: o Johnny Silverhand, a banda Samurai, o "breathtaking" do Keanu e a ciberpsicose.
  samurott: 'Acorda, samurai. Temos uma cidade pra queimar.',
  toxtricity: 'Faria um show com a Samurai.',
  milotic: 'You’re breathtaking!',
  genesect: 'Cromado demais. Cuidado com a ciberpsicose.',
  // Fortnite: o Peely, a banana.
  tropius: 'Primo do Peely.',
  // Gamble With Your Friends: a conta e a dívida divididas com os amigos, e a rodada que nunca é a última.
  gimmighoul: 'A conta é de todo mundo. A dívida também.',
  chansey: 'Só mais uma rodada. Agora vai.',
  // Risk of Rain: os Lemurianos, o Fungo Agitado que cura parado e o ursinho dos Tempos Difíceis.
  salandit: 'Lemuriano. Nunca vem sozinho.',
  foongus: 'Fica parado que ele cura.',
  ursaring: 'Tempos Difíceis. Às vezes o golpe nem pega.',
  // Fallout: a frase de abertura, o Radscorpion e o Mirelurk.
  kingambit: 'A guerra… a guerra nunca muda.',
  drapion: 'Radscorpion. Mira na cauda.',
  kingler: 'Mirelurk. Mira na cara, a carapaça aguenta.',
  // Enigma do Medo: o Lupi e o Outro Lado.
  lillipup: 'Cadê o Lupi?',
  gengar: 'Veio do Outro Lado.',
  // Red Dead Redemption 2: o plano e a fé do Dutch, o Taiti, o lumbago do Tio e o elogio ao cavalo.
  cacturne: 'Eu tenho um plano!',
  honchkrow: 'Tenha um pouco de fé, Arthur!',
  bisharp: 'Só precisamos de mais dinheiro. Depois, Taiti.',
  slaking: 'Não posso ajudar, é o meu lumbago.',
  mudsdale: 'Belo cavalo, parceiro.',
  rapidash: 'Belo cavalo, parceiro.',
  // Os favoritos do dev.
  mudkip: 'Ouvi dizer que você gosta de Mudkip.',
  swampert: 'Inicial favorito do dev.',
  shaymin: { text: 'Obrigado por existir.', petals: true },
  shellos: 'Rosa ou azul? Leste ou oeste? Os dois, né?',
  gastrodon: 'Rosa ou azul? Leste ou oeste? Os dois, né?',
  // Recados do dev: para os Pokémon dos outros temas e mais alguns.
  zoroark: 'Pokémon de twink.',
  wailord: 'Por que isso é teu bicho favorito?',
  haxorus: 'Não, você não precisa de 31 em ataque especial.',
  empoleon: 'Vai, Corinthians!',
  serperior: 'Mlk indeciso, não sei nem em que Pokémon boto esse texto.',
  delibird: 'Feliz Natal!',
  maushold: 'Odeio gente feliz.',
  groudon: 'Inter na série B!!!',
  chandelure: 'Espero que o São Paulo vá pra série B logo logo.',
  lopunny: 'Não, só não…',
  squirtle: 'Praise the dog.',
  vaporeon: 'Sim, eu já sei.',
};

/*
  No tema do Nickit (./petrova): as de Devoradores de Estrelas acima, menos as da Taumoeba, que entregam a história, e
  mais algumas.
*/
const { dwebble, crustle, solgaleo, necrozma, vikavolt } = SHEET_QUOTES;
const PETROVA_QUOTES = {
  dwebble,
  crustle,
  solgaleo,
  necrozma,
  vikavolt,
  nickit: 'Que pegadas? Não tem pegada nenhuma.',
  thievul: 'Levou a Berry e ainda varreu o chão.',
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
  serperior: 'Paralisa só com o olhar. Nem precisou da Força.',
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

/** As falas de cada tema que tem uma lista: tema → espécie → fala. */
export const THEME_QUOTES = {
  heracross: SHEET_QUOTES,
  nickit: PETROVA_QUOTES,
  'mr-rime': NIGHTS_QUOTES,
  chandelure: UNDERGROUND_QUOTES,
  eevee: COFFEE_QUOTES,
  serperior: FORCE_QUOTES,
  mimikyu: HORROR_QUOTES,
};

/** A fala da ficha no tema: a da espécie ou, no subsolo, a de quem tem fraqueza 4× (`quadruple`), pelo nº da Pokédex. */
export function sheetQuoteFor(theme, species, { number = 0, quadruple = false } = {}) {
  const own = THEME_QUOTES[theme]?.[species];
  if (own || theme !== 'chandelure' || !quadruple) return own;
  return FOUR_TIMES[number % FOUR_TIMES.length];
}

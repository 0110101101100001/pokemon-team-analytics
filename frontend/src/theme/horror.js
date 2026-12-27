/*
  Halloween no tema do Mimikyu, outubro: os textos (quem os usa é ./themeCopy). As falas da ficha ficam em ./sheetQuotes,
  que só a ficha carrega; o toque do telefone, em ./themeSound; as fitas da prateleira, em ThemeFx.
  Quem fala é a voz ao telefone de Pânico, que adora perguntar de filme de terror: cada frase é de um. Na ordem, Pânico
  (duas), O Iluminado, O Chamado, Tubarão, Obsessão, Jogos Mortais e Um Lugar Silencioso.
  Sem spoiler: só as premissas, e nunca quem está por trás da máscara.
*/
export const HORROR_THEME = 'mimikyu';

export const HORROR_COPY = {
  speaker: 'Voz ao telefone',
  lines: [
    'Alô? Qual é o seu Pokémon favorito?',
    'Ele disse “já volto”. Nunca diga isso.',
    'Só busca e nenhuma diversão. Tente outro nome.',
    'Esse só aparece daqui a sete dias.',
    'Você vai precisar de um filtro maior.',
    'Um desejo só, e você gastou nesse nome?',
    'Quer jogar um jogo? Digite outro nome.',
    'Digite baixo. Eles escutam o teclado.',
  ],
  // O clássico do telefone: quem liga já está dentro de casa.
  notFound: { title: 'A ligação vem de dentro do site', description: 'E este endereço não existe. Então, quem ligou?', action: 'Desligar' },
  networkError: 'Cortaram o fio do telefone',
  // Obsessão: o desejo é um só, e é atendido ao pé da letra. A última frase não se parte: sem espaço, desce inteira.
  favorite: (name) => `Desejo atendido: ${name} está nos favoritos. E\u00a0obcecado\u00a0por\u00a0você.`,
  joined: (name, place) => `Elenco confirmado: ${name} entrou no time (${place}).`,
  full: (size) => `O time já tem ${size} Pokémon. Um deles está mentindo.`,
  saved: 'Build salva. Ela volta na sequência.',
};

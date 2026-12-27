/*
  Dia de Star Wars (4 de maio) no tema do Serperior: os textos (quem os usa é ./themeCopy). As falas da ficha ficam em
  ./sheetQuotes, que só a ficha carrega; a lâmina que acende, em ./themeSound.
  Quem fala é o Qui-Gon de A Ameaça Fantasma: o peixe maior, o foco que determina a realidade, os midi-chlorians e o
  Conselho. Uma das frases é de Duna, de propósito: quem anda com ritmo na areia chama os vermes.
*/
export const FORCE_THEME = 'serperior';

export const FORCE_COPY = {
  speaker: 'Qui-Gon',
  lines: [
    'Sempre há um peixe maior. Pokémon, nenhum.',
    'O seu filtro determina a sua realidade.',
    'Contei os midi-chlorians desse nome: zero.',
    'Concentre-se no aqui e agora. Aqui, nada.',
    'O Conselho recusou esse nome. Eu insistiria.',
    'Busque sem ritmo. Com ritmo, vêm os vermes.',
  ],
  notFound: { title: 'Este não é o endereço que você procura', description: 'Pode circular.', action: 'Seguir viagem' },
  networkError: 'Uma perturbação na rede',
  favorite: (name) => `A Força é grande em ${name}: está nos favoritos.`,
  joined: (name, place) => `O Conselho aprovou: ${name} entrou no time (${place}).`,
  full: (size) => `O Conselho está completo: o time já tem ${size} Pokémon.`,
  saved: 'Build salva nos arquivos do Templo.',
};

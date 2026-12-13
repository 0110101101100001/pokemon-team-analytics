import { describe, expect, it } from 'vitest';
import {
  ALL_ROW, BALLS, EMPTY_BOARD, applyPick, boardPool, boardProgress, boardSpriteScale, boardSpriteSources, categoryCandidates,
  cellCandidates, isShinySlot, parseBoard, reconcileBoards, sanitizeBoard, serializeBoard, teamCandidates, toggleShiny,
} from './favoritesBoard';

const list = [
  { name: 'pikachu', id: 25, number: 25, types: ['electric'], generation: 1, rarity: 'common' },
  { name: 'raichu', id: 26, number: 26, types: ['electric'], generation: 1, rarity: 'common' },
  { name: 'raichu-alola', id: 10100, number: 26, types: ['electric', 'psychic'], generation: 7, rarity: 'common', region: 'alola', isForm: true },
  { name: 'eevee', id: 133, number: 133, types: ['normal'], generation: 1, rarity: 'common' },
  { name: 'mew', id: 151, number: 151, types: ['psychic'], generation: 1, rarity: 'mythical' },
  { name: 'swampert', id: 260, number: 260, types: ['water', 'ground'], generation: 3, rarity: 'common' },
  { name: 'butterfree', id: 12, number: 12, types: ['bug', 'flying'], generation: 1, rarity: 'common' },
  { name: 'lycanroc-midday', id: 745, number: 745, types: ['rock'], generation: 7, rarity: 'common' },
  { name: 'lycanroc-dusk', id: 10152, number: 745, types: ['rock'], generation: 7, rarity: 'common', isForm: true },
  { name: 'darmanitan-galar-standard', id: 10177, number: 555, types: ['ice'], generation: 8, rarity: 'common', region: 'galar', isForm: true },
  { name: 'darmanitan-galar-zen', id: 10178, number: 555, types: ['ice', 'fire'], generation: 8, rarity: 'common', region: 'galar', isForm: true },
];
const pool = boardPool(list, [
  { id: 10198, name: 'butterfree-gmax', types: ['bug', 'flying'] },
  { id: 10083, name: 'pikachu-phd', types: ['electric'] },
  { id: 10159, name: 'eevee-starter', types: ['normal'] },
  { id: 10094, name: 'pikachu-original-cap', types: ['electric'] },
]);
const names = (entries) => entries.map((entry) => entry.name);

describe('quadro de favoritos', () => {
  it('pseudo-lendário só no último estágio; lendário de capa com as formas da capa; Poké Bola só bola de verdade', () => {
    const extra = boardPool([
      { name: 'dratini', id: 147, number: 147, types: ['dragon'], generation: 1, rarity: 'common' },
      { name: 'dragonite', id: 149, number: 149, types: ['dragon', 'flying'], generation: 1, rarity: 'common' },
      { name: 'articuno', id: 144, number: 144, types: ['ice', 'flying'], generation: 1, rarity: 'legendary' },
      { name: 'lugia', id: 249, number: 249, types: ['psychic', 'flying'], generation: 2, rarity: 'legendary' },
      { name: 'eternatus', id: 890, number: 890, types: ['poison', 'dragon'], generation: 8, rarity: 'legendary' },
      { name: 'calyrex', id: 898, number: 898, types: ['psychic', 'grass'], generation: 8, rarity: 'legendary' },
      { name: 'goodra-hisui', id: 10242, number: 706, types: ['steel', 'dragon'], generation: 8, rarity: 'common', region: 'hisui', isForm: true },
      { name: 'kyurem-black', id: 10022, number: 646, types: ['dragon', 'ice'], generation: 5, rarity: 'legendary', isForm: true },
      { name: 'necrozma-ultra', id: 10157, number: 800, types: ['psychic', 'dragon'], generation: 7, rarity: 'legendary', isForm: true },
    ]);
    expect(names(categoryCandidates(extra, 'pseudo'))).toEqual(['dragonite', 'goodra-hisui']);
    expect(names(categoryCandidates(extra, 'cover-legendary'))).toEqual(['lugia', 'kyurem-black']);
    expect(BALLS).toContain('lure-ball');
    expect(BALLS).not.toContain('light-ball');
    expect(BALLS).not.toContain('iron-ball');
  });

  it('entram espécies e formas da Pokédex, Megas e Gigantamax; variantes cosméticas ficam fora', () => {
    const all = names(pool);
    expect(all).not.toContain('eevee-starter');
    const variants = boardPool([
      'basculin-blue-striped', 'basculin-white-striped', 'meowstic-female', 'magearna-original', 'gimmighoul-roaming', 'pumpkaboo-large',
      'aegislash-blade', 'darmanitan-galar-zen', 'zygarde-complete',
    ].map((name, index) => ({ name, id: 10001 + index, number: 1, types: ['normal'], generation: 7, rarity: 'common', isForm: true })));
    expect(names(variants.filter((entry) => !entry.isMega))).toEqual([
      'basculin-blue-striped', 'basculin-white-striped', 'meowstic-female', 'magearna-original', 'darmanitan-galar-zen', 'zygarde-complete',
    ]);
    expect(all).toEqual(expect.arrayContaining(['raichu-alola', 'lycanroc-dusk', 'raichu-mega-x', 'butterfree-gmax']));
  });

  it('a Gigantamax de uma forma entra no quadro (as duas do Urshifu)', () => {
    const urshifu = boardPool([
      { name: 'urshifu-single-strike', id: 892, number: 892, types: ['fighting', 'dark'], generation: 8, rarity: 'legendary' },
      { name: 'urshifu-rapid-strike', id: 10191, number: 892, types: ['fighting', 'water'], generation: 8, rarity: 'legendary', isForm: true },
    ], [
      { id: 10226, name: 'urshifu-single-strike-gmax', types: ['fighting', 'dark'] },
      { id: 10227, name: 'urshifu-rapid-strike-gmax', types: ['fighting', 'water'] },
    ]);
    expect(names(categoryCandidates(urshifu, 'gigantamax'))).toEqual(['urshifu-single-strike-gmax', 'urshifu-rapid-strike-gmax']);
    expect(names(cellCandidates(urshifu, 8, 'form'))).toEqual(['urshifu-single-strike-gmax', 'urshifu-rapid-strike-gmax']);
  });

  it('a Mega de uma forma do quadro entra, com o número e a geração da espécie (Meowstic fêmea)', () => {
    const meowstic = boardPool([
      { name: 'meowstic-male', id: 678, number: 678, types: ['psychic'], generation: 6, rarity: 'common' },
      { name: 'meowstic-female', id: 10025, number: 678, types: ['psychic'], generation: 6, rarity: 'common', isForm: true },
    ]);
    const mega = meowstic.find((entry) => entry.name === 'meowstic-female-mega');
    expect(mega).toMatchObject({ number: 678, generation: 6, introGeneration: 9, isMega: true });
    expect(names(cellCandidates(meowstic, 6, 'form'))).toEqual(['meowstic-male-mega', 'meowstic-female-mega']);
  });

  it('o quadro da conta vence o do navegador, e o do navegador fica para o Desfazer', () => {
    const local = { ...EMPTY_BOARD, team: ['pikachu'] };
    const remote = { ...EMPTY_BOARD, team: ['eevee'], extra: 'ignorado' };
    expect(reconcileBoards(local, null)).toEqual({ board: local, replaced: null });
    const merged = reconcileBoards(local, remote);
    expect(merged.board.team).toEqual(['eevee']);
    expect(merged.board).not.toHaveProperty('extra');
    expect(merged.replaced).toBe(local);
    // Navegador vazio ou igual à conta: nada a desfazer.
    expect(reconcileBoards(EMPTY_BOARD, remote).replaced).toBeNull();
    expect(reconcileBoards(merged.board, remote).replaced).toBeNull();
  });

  it('formas alternativas contam na geração em que surgiram; Megas também na da estreia, e em Lendário', () => {
    const extra = boardPool([
      { name: 'zygarde-50', id: 718, number: 718, types: ['dragon', 'ground'], generation: 6, rarity: 'legendary' },
      { name: 'zygarde-complete', id: 10120, number: 718, types: ['dragon', 'ground'], generation: 7, rarity: 'legendary', isForm: true },
      { name: 'greninja', id: 658, number: 658, types: ['water', 'dark'], generation: 6, rarity: 'common' },
      { name: 'greninja-ash', id: 10117, number: 658, types: ['water', 'dark'], generation: 7, rarity: 'common', isForm: true },
    ]);
    expect(names(cellCandidates(extra, 7, 'dragon'))).toEqual(['zygarde-complete']);
    expect(names(cellCandidates(extra, 7, 'dark'))).toEqual(['greninja-ash']);
    expect(names(cellCandidates(extra, 7, 'legend'))).toEqual(['zygarde-complete']);
    expect(names(cellCandidates(extra, 9, 'legend'))).toEqual(['zygarde-mega']);
    expect(names(cellCandidates(extra, 6, 'legend'))).toEqual(['zygarde-50', 'zygarde-mega']);
    expect(names(cellCandidates(extra, 6, 'form'))).toContain('greninja-mega');
    expect(names(cellCandidates(extra, 6, 'form'))).not.toContain('greninja');
  });

  it('a célula exige o tipo e a geração; a forma regional conta só na geração da região', () => {
    expect(names(cellCandidates(pool, 1, 'electric'))).toEqual(['pikachu', 'raichu']);
    expect(names(cellCandidates(pool, 7, 'electric'))).toEqual(['raichu-alola']);
    expect(names(cellCandidates(pool, 1, 'psychic'))).toEqual(['mew']);
  });

  it('a coluna Geração escolhe entre os da linha, e a linha Todos entre os da coluna', () => {
    const cells = { '1:electric': 'pikachu', '1:psychic': 'mew', '7:psychic': 'raichu-alola', '1:starter': 'pikachu' };
    expect(names(cellCandidates(pool, 1, 'generation', cells))).toEqual(['pikachu', 'mew']);
    expect(names(cellCandidates(pool, 3, 'generation', cells))).toEqual([]);
    expect(names(cellCandidates(pool, ALL_ROW, 'psychic', cells))).toEqual(['mew', 'raichu-alola']);
    const corner = { ...cells, '1:generation': 'mew', 'all:psychic': 'mew', 'all:electric': 'pikachu' };
    // O canto junta a linha Todos e a coluna Geração.
    expect(names(cellCandidates(pool, ALL_ROW, 'generation', corner))).toEqual(['pikachu', 'mew']);
    const board = { ...EMPTY_BOARD, cells: { ...cells, '1:generation': 'mew', 'all:psychic': 'mew', 'all:generation': 'mew' } };
    // Trocar o Mew tira dele a Geração I e o Todos (os dois dependiam dele).
    expect(applyPick(board, { kind: 'cell', row: 1, column: 'psychic' }, null, pool).cells).toEqual({
      '1:electric': 'pikachu', '7:psychic': 'raichu-alola', '1:starter': 'pikachu',
    });
  });

  it('Pikachu cosplay e de boné só na categoria deles; o Shiny favorito aceita qualquer outro', () => {
    expect(names(categoryCandidates(pool, 'pikachu-cosplay'))).toEqual(['pikachu-phd', 'pikachu-original-cap']);
    expect(names(cellCandidates(pool, 1, 'electric'))).toEqual(['pikachu', 'raichu']);
    expect(names(teamCandidates(pool))).not.toContain('pikachu-phd');
    expect(names(categoryCandidates(pool, 'shiny'))).toEqual(expect.arrayContaining(['pikachu', 'raichu-mega-x', 'butterfree-gmax']));
    expect(names(categoryCandidates(pool, 'shiny'))).not.toContain('pikachu-phd');
  });

  it('Vivillon e Alcremie favoritos escolhem entre as estampas, que não entram no resto do quadro', () => {
    const extra = boardPool([
      { name: 'vivillon', id: 666, number: 666, types: ['bug', 'flying'], generation: 6, rarity: 'common' },
      { name: 'alcremie', id: 869, number: 869, types: ['fairy'], generation: 8, rarity: 'common' },
    ], [{ id: 10086, name: 'alcremie-gmax', types: ['fairy'] }]);
    const vivillon = categoryCandidates(extra, 'vivillon');
    expect(vivillon).toHaveLength(20);
    expect(vivillon[0].name).toBe('vivillon');
    expect(vivillon.find((entry) => entry.name === 'vivillon-poke-ball').id).toBe('666-poke-ball');
    const alcremie = categoryCandidates(extra, 'alcremie');
    expect(alcremie).toHaveLength(63);
    expect(names(alcremie)).toContain('alcremie-rainbow-swirl-ribbon-sweet');
    expect(names(alcremie)).not.toContain('alcremie-gmax');
    expect(names(cellCandidates(extra, 6, 'bug'))).toEqual(['vivillon']);
    expect(names(teamCandidates(extra))).toEqual(['vivillon', 'alcremie']);
    expect(boardSpriteSources('869-ruby-cream-love-sweet', 'pixel', true)[0].src).toContain('/pokemon/shiny/869-ruby-cream-love-sweet.png');
  });

  it('qualquer espaço pode sair shiny; no time, o shiny acompanha o Pokémon', () => {
    const cell = { kind: 'cell', row: 1, column: 'electric' };
    let board = applyPick(EMPTY_BOARD, cell, 'pikachu', pool);
    board = toggleShiny(board, cell);
    expect(isShinySlot(board, cell)).toBe(true);
    expect(isShinySlot(board, { kind: 'category', id: 'shiny' })).toBe(true);
    board = { ...board, team: ['pikachu', 'mew', 'eevee'] };
    board = toggleShiny(board, { kind: 'team', slot: 2 });
    board = applyPick(board, { kind: 'team', slot: 0 }, null, pool);
    expect(board.team).toEqual(['mew', 'eevee']);
    expect(isShinySlot(board, { kind: 'team', slot: 1 })).toBe(true);
    expect(applyPick(board, cell, null, pool).shiny).toEqual(['team:1']);
    expect(boardSpriteSources(25, 'pixel', true).map(({ src }) => src.split('/sprites/')[1])).toEqual(['pokemon/shiny/25.png', 'pokemon/25.png']);
    expect(boardSpriteSources(25, 'home', true)[0].src).toContain('other/home/shiny/25.png');
  });

  it('Forma alt. aceita regionais, Megas e Gigantamax, cada uma na sua geração; nunca a espécie padrão', () => {
    const gen1 = names(cellCandidates(pool, 1, 'form'));
    expect(gen1).toEqual(expect.arrayContaining(['raichu-mega-x', 'butterfree-gmax']));
    expect(names(cellCandidates(pool, 8, 'form'))).toContain('butterfree-gmax');
    expect(gen1).not.toContain('raichu-alola');
    expect(gen1).not.toContain('raichu');
    expect(names(cellCandidates(pool, 7, 'form'))).toEqual(['raichu-alola']);
    expect(names(cellCandidates(pool, 7, 'rock'))).toContain('lycanroc-dusk');
    expect(names(cellCandidates(pool, 3, 'form'))).toContain('swampert-mega');
    expect(names(cellCandidates(pool, 1, 'electric'))).not.toContain('raichu-mega-x');
    expect(names(cellCandidates(pool, 1, 'legend'))).toEqual(['mew']);
  });

  it('categorias e time sem Mega nem Gigantamax, a não ser nas categorias delas', () => {
    expect(names(cellCandidates(pool, 1, 'starter'))).toEqual(['pikachu', 'eevee']);
    expect(names(categoryCandidates(pool, 'gigantamax'))).toEqual(['butterfree-gmax']);
    expect(names(categoryCandidates(pool, 'pikachu-clone'))).toEqual([]);
    expect(names(categoryCandidates(pool, 'regional-bug'))).toEqual(['butterfree']);
    const regional = boardPool([
      { name: 'ledyba', id: 165, number: 165, types: ['bug', 'flying'], generation: 2, rarity: 'common' },
      { name: 'spinarak', id: 167, number: 167, types: ['bug', 'poison'], generation: 2, rarity: 'common' },
      { name: 'spearow', id: 21, number: 21, types: ['normal', 'flying'], generation: 1, rarity: 'common' },
      { name: 'pidgey', id: 16, number: 16, types: ['normal', 'flying'], generation: 1, rarity: 'common' },
      { name: 'lillipup', id: 506, number: 506, types: ['normal'], generation: 5, rarity: 'common' },
      { name: 'patrat', id: 504, number: 504, types: ['normal'], generation: 5, rarity: 'common' },
      { name: 'squawkabilly', id: 931, number: 931, types: ['normal', 'flying'], generation: 9, rarity: 'common' },
      { name: 'kilowattrel', id: 941, number: 941, types: ['electric', 'flying'], generation: 9, rarity: 'common' },
    ]);
    expect(names(categoryCandidates(regional, 'regional-bug'))).toEqual(['spinarak']);
    expect(names(categoryCandidates(regional, 'regional-bird'))).toEqual(['pidgey', 'kilowattrel']);
    expect(names(categoryCandidates(regional, 'regional-mammal'))).toEqual(['patrat']);
    expect(names(categoryCandidates(pool, 'new-evolution'))).toEqual([]);
    expect(names(teamCandidates(pool))).not.toContain('butterfree-gmax');
  });

  it('o quadro salvo perde o que não cabe mais no espaço', () => {
    const board = {
      ...EMPTY_BOARD,
      cells: { '1:electric': 'raichu-alola', '1:form': 'raichu-mega-x', '7:rock': 'lycanroc-dusk', '1:normal': 'eevee' },
      team: ['pikachu-phd', 'swampert'],
      categories: { 'pikachu-clone': 'pikachu-phd', gigantamax: 'butterfree-gmax', type: 'grass' },
      shiny: ['1:electric', '1:normal'],
    };
    expect(sanitizeBoard(board, pool)).toEqual({
      ...EMPTY_BOARD,
      cells: { '1:form': 'raichu-mega-x', '7:rock': 'lycanroc-dusk', '1:normal': 'eevee' },
      team: ['swampert'],
      categories: { gigantamax: 'butterfree-gmax', type: 'grass' },
      shiny: ['1:normal'],
    });
    const clean = { ...EMPTY_BOARD, cells: { '1:normal': 'eevee' } };
    expect(sanitizeBoard(clean, pool)).toBe(clean);
  });

  it('o estado salvo é limpo ao ler e some quando o quadro fica vazio', () => {
    const board = parseBoard(JSON.stringify({
      title: 'Meus',
      cells: { '1:electric': 'pikachu', '10:water': 'x', '1:nada': 'mew', 'all:generation': 'mew', '2:fire': '<script>' },
      team: ['swampert', 7, 'mew'],
      categories: { type: 'grass', ball: 'dive-ball', mythical: 'mew', unknown: 'mew', 'regional-bird': 'Bad Name', 'showcase-1': 'mew' },
      shiny: ['1:electric', 'team:0', 'category:mythical', 'team:9', 'x', 7],
    }));
    expect(board).toEqual({
      title: 'Meus',
      style: 'pixel',
      cells: { '1:electric': 'pikachu', 'all:generation': 'mew' },
      team: ['swampert', 'mew'],
      categories: { mythical: 'mew', type: 'grass', ball: 'dive-ball' },
      shiny: ['1:electric', 'team:0', 'category:mythical'],
    });
    expect(parseBoard('não é json')).toBe(EMPTY_BOARD);
    expect(parseBoard(JSON.stringify({ cells: { '1:mega': 'raichu-mega-x' } })).cells).toEqual({ '1:form': 'raichu-mega-x' });
    expect(parseBoard(JSON.stringify({ categories: { ball: 'light-ball' } })).categories).toEqual({});
    expect(serializeBoard(EMPTY_BOARD)).toBeNull();
    expect(boardProgress(board).done).toBe(7);
    expect(parseBoard(JSON.stringify({ style: 'home' })).style).toBe('home');
    expect(serializeBoard({ ...EMPTY_BOARD, style: 'home' })).not.toBeNull();
  });

  it('pixel art amplia por inteiro e reduz quando não cabe; o HOME ocupa a caixa', () => {
    expect(boardSpriteScale({ w: 20, h: 25 }, 56, true)).toBe(2);
    expect(boardSpriteScale({ w: 70, h: 40 }, 56, true)).toBeCloseTo(0.8);
    expect(boardSpriteScale({ w: 100, h: 140 }, 56, false)).toBeCloseTo(0.4);
  });
});

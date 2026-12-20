# Paridade da calculadora de dano

Comparação entre o motor antigo (a fórmula própria que ficava em `frontend/src/utils/damage.js`) e a [@smogon/calc](https://github.com/smogon/damage-calc) 0.12.0 pelo adaptador `frontend/src/utils/calcEngine.js`. Os cenários estão em `frontend/src/utils/calcEngine.parity.test.js`, que compara os 16 resultados de um acerto em batalha simples, nível 50, com IVs 31. O motor antigo saiu do código; os resultados dele ficaram gravados em `frontend/src/utils/__fixtures__/oldEngineRolls.json`.

Dos 45 cenários, 43 dão os mesmos 16 resultados nos dois motores. As duas divergências são falhas do motor antigo, que só ficam registradas aqui. Os testes antigos da calculadora, que agora rodam no motor novo, acharam três falhas da biblioteca, corrigidas no adaptador (ver abaixo).

## Divergências

| cenário | damage.js | @smogon/calc | quem está certo | fonte |
|---|---|---|---|---|
| Tough Claws (Charizard-Mega-X, Dragon Claw contra Snorlax) | 97–115 | 126–148 | @smogon/calc | Tough Claws multiplica por 1,3 (5325/4096) o poder dos golpes de contato. O motor antigo não tem a habilidade. Bulbapedia, "Tough Claws"; `mechanics/gen789.js` da biblioteca. |
| Eruption com metade do HP (Heatran com 99 de 198) | 118–141 | 60–72 | @smogon/calc | O poder é 150 × HP atual ÷ HP máximo, com mínimo de 1, então 75 aqui. O motor antigo usava 150 sempre, porque o dado do golpe tem poder fixo e a regra do poder variável não rodava. Bulbapedia, "Eruption"; `mechanics/gen789.js`, `case 'Eruption'`. |

## Falhas da biblioteca corrigidas no adaptador

| caso | @smogon/calc | correção em `calcEngine.js` | fonte |
|---|---|---|---|
| Hidden Power com Normalize | vira Normal e ganha ×1,2 | a conta roda sem a habilidade | Showdown, `data/abilities.ts`: `normalize` tem `hiddenpower` na lista `noModifyType`. |
| Golpe Max com Normalize | Max Strike sem o ×1,2 (`!move.isMax && hasAteAbilityTypeChange`) | Max Strike com poder × 4915/4096 | Showdown, `sim/battle-actions.ts` (`useMoveInner` roda ModifyType de novo no golpe Max) e `data/abilities.ts` (`onBasePower` de `normalize`). |
| Golpe Z contra Protect sem cristal Z | 0 de dano: o 1/4 só vale se o item tem " Z" no nome | a conta usa o cristal Z do tipo | Bulbapedia, "Z-Move": atravessa Protect com 1/4 do dano. A calculadora deixa usar Z sem escolher o item. |

O adaptador também passa à biblioteca o que ela não lê sozinha: o peso da calculadora (Grass Knot, Low Kick, Heavy Slam), Dynamax em todo golpe Max e o poder dobrado do Pursuit em quem troca.

## Duplas e Champions

Conferido no motor do calc.pokemonshowdown.com: Heat Wave de Charizard-Mega-Y Modest com 252 de AtqE, no sol, contra Incineroar Careful com 252 de HP e 4 de DefE, em duplas, dá 57–68 (28,2–33,6%) nos dois. Sem a redução de 25%, dá 76–90. As mecânicas do Champions (geração 0 da biblioteca) dão o mesmo resultado. Light Ball dobra o ataque do Pikachu e Life Orb multiplica por 1,3 no Champions. Nenhum Pokémon do Champions tem Fluffy ou Prism Armor. Pokémon fora do Champions caem nas mecânicas da geração 9, sem perder habilidade e item.

## Cinco contas conferidas no calc.pokemonshowdown.com

Resultados iguais, rolagem por rolagem, entre o adaptador e o motor do site:

| conta | resultado |
|---|---|
| 252 Atk Choice Band Garchomp Earthquake vs. 252 HP / 0 Def Heatran | 492–580 |
| 252+ SpA Charizard-Mega-Y Heat Wave vs. 252 HP / 4+ SpD Incineroar no sol, em duplas | 57–68 |
| 252+ Atk Life Orb Tera Normal Dragonite Extreme Speed vs. 252 HP / 252+ Def Multiscale Dragonite | 38–45 |
| 252+ Atk Miracle Seed Rillaboom Grassy Glide vs. 252 HP / 252+ Def Rotom-Wash em Grassy Terrain, com Reflect | 55–66 |
| 252+ Atk Kingambit queimado e com −1 Kowtow Cleave vs. 252 HP / 252+ Def Gholdengo, crítico | 93–109 |

## Cenários que batem

STAB neutro; eficácia 4×, 2×, 0,5× e 0,25×; imunidade (Earthquake em Corviknight); crítico; sol e chuva em golpe de Fogo; Electric Terrain; Grassy Terrain no Earthquake; Reflect; Light Screen; queimadura; +2 e −1 de Atk (Intimidate já aplicado); +2 de Def do alvo; Life Orb; Choice Band; Choice Specs; Assault Vest; Expert Belt; Occa Berry; Mystic Water; Adaptability; Huge Power; Multiscale com HP cheio; Levitate; Thick Fat; Sheer Force; Bullet Seed com 3 acertos; Skill Link com 5 acertos; Low Kick e Heavy Slam pelo peso; Gyro Ball pela velocidade; Seismic Toss e Super Fang (dano fixo); Tera do mesmo tipo e de outro tipo; Charizard-Mega-Y no sol; Knock Off com item; Facade com queimadura.

## O que fica no adaptador

A biblioteca faz a conta, e o adaptador mantém o que é da calculadora do site:

- os motivos em português de um golpe não acertar: Protect, Max Guard, imunidades por tipo ou habilidade, Wonder Guard, e Fake Out e First Impression fora do primeiro turno;
- o dano fixo de Counter, Mirror Coat, Metal Burst, Bide, Endeavor, Final Gambit e dos golpes de nocaute em um golpe, que depende do último golpe recebido ou do HP atual;
- a nota do poder variável e o poder dos golpes que dependem de algo que a biblioteca não recebe (Fling, Natural Gift, Beat Up);
- a ordem de ação já decidida no turno simulado, para Bolt Beak e Fishious Rend;
- o tipo exibido, o STAB e a eficácia, pelas mesmas regras do resto da calculadora.

Os atributos entram prontos da calculadora, com natureza, EVs ou pontos do Champions já aplicados. O adaptador também devolve ao objeto copiado pela biblioteca os atributos que ela recalcularia por conta própria.

Hazards, o saldo de cada fim de turno, a confusão e as chances de nocaute continuam próprios, em `residual.js` e `knockout.js`. A velocidade fica em `speed.js`, e as regras de tipo, item e campo que a interface usa ficam em `battleRules.js`.

## Desempenho

Uma conta da biblioteca custa cerca de 50 µs no adaptador, contra 2 µs da fórmula antiga. A calculadora faz poucas contas por mudança. O Esboço faz milhares no teste do meta: nos estilos Livre e Sol do OU de teste, a geração foi de 0,26 s para 1,4 s. Ela roda em lotes sem travar a página, e só na primeira vez em cada tier e clima. O adaptador guarda os Pokémon já montados e faz cópias rápidas no lugar do `clone()` da biblioteca.

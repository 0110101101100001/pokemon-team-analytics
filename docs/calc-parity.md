# Paridade da calculadora de dano

Comparação entre o motor antigo (`frontend/src/utils/damage.js`) e a [@smogon/calc](https://github.com/smogon/damage-calc) 0.12.0 pelo adaptador `frontend/src/utils/calcEngine.js`. Os cenários estão em `frontend/src/utils/calcEngine.parity.test.js`, que compara os 16 resultados de um acerto em batalha simples, nível 50, com IVs 31.

Dos 45 cenários, 43 dão os mesmos 16 resultados nos dois motores. As duas divergências são falhas do motor antigo, que só ficam registradas aqui. Nenhuma falha da biblioteca apareceu, então o adaptador não corrige nenhuma conta.

## Divergências

| cenário | damage.js | @smogon/calc | quem está certo | fonte |
|---|---|---|---|---|
| Tough Claws (Charizard-Mega-X, Dragon Claw contra Snorlax) | 97–115 | 126–148 | @smogon/calc | Tough Claws multiplica por 1,3 (5325/4096) o poder dos golpes de contato. O motor antigo não tem a habilidade. Bulbapedia, "Tough Claws"; `mechanics/gen789.js` da biblioteca. |
| Eruption com metade do HP (Heatran com 99 de 198) | 118–141 | 60–72 | @smogon/calc | O poder é 150 × HP atual ÷ HP máximo, com mínimo de 1, então 75 aqui. O motor antigo usava 150 sempre, porque o dado do golpe tem poder fixo e a regra do poder variável não rodava. Bulbapedia, "Eruption"; `mechanics/gen789.js`, `case 'Eruption'`. |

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

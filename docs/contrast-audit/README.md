# Auditoria de contraste — 01/12/2026

16 temas (o pedido falava em 12; o site tem 16) × 4 telas (Pokédex, Ficha do Pokémon, Calculadora, Liga), a 1440px,
mais um teste de tokens que cruza todos os pares exigidos em todos os temas. Nenhum valor da paleta-base
(`--bg`, `--surface`, `--border`, `--ink`, `--accent`, `--secondary`, `--header`) mudou: o `git diff` de `themes.css`
não tem nenhuma linha desses tokens.

## Como rodar

- `npm run audit:contrast` — teste de tokens (`src/theme/contrast-audit.test.js` + `themes.test.js`). Também roda no
  `npm test`, que já está no CI: um par abaixo do exigido quebra o build.
- `npm run audit:contrast:page` — auditoria na página (`scripts/contrast-audit/run.mjs`), com o `npm run dev` no ar.
  O Playwright não é dependência do projeto: defina `PLAYWRIGHT_PATH` para uma instalação existente. Sem ele, cole
  `scripts/contrast-audit/audit.js` no console e chame `contrastAudit()`.

Método da página: cor computada do texto e fundo efetivo (ancestrais compostos com alfa). Onde o fundo é textura,
gradiente ou imagem (header, cards de papel), o texto é escondido, a página é fotografada e a razão é o pior caso
atrás das letras, desprezando o 1% de pixels mais extremos (antisserrilhado e grãos isolados); o menor pixel fica no
JSON. Texto normal ≥ 4,5:1; texto grande (≥ 24px ou ≥ 18,66px negrito) ≥ 3:1; bordas, segmentos, ícones, chips e
anel de foco ≥ 3:1. Elementos desabilitados aparecem no JSON e não contam.

## Antes e depois (auditoria na página)

| tema | antes | antes, sem o falso positivo da Calculadora | depois |
|---|---|---|---|
| smeargle | 14 | 12 | 0 |
| wailord | 21 | 19 | 0 |
| empoleon | 9 | 7 | 0 |
| groudon | 20 | 18 | 0 |
| zoroark | 20 | 18 | 0 |
| chandelure | 19 | 17 | 0 |
| serperior | 14 | 12 | 0 |
| pikachu | 8 | 6 | 0 |
| sylveon | 8 | 6 | 0 |
| haxorus | 19 | 17 | 0 |
| heracross | 19 | 17 | 0 |
| darkrai | 19 | 17 | 0 |
| aggron | 19 | 17 | 0 |
| ninetales-shiny | 19 | 17 | 0 |
| staraptor | 8 | 6 | 0 |
| maushold | 14 | 12 | 0 |
| **total** | **250** | **218** | **0** |

Detalhes linha a linha: `antes.md`/`antes.json` e `depois.md`/`depois.json`. Duas ressalvas sobre o "antes": o texto
de login da Calculadora estava dentro de um `<details>` fechado (não aparece na tela; a auditoria só passou a ignorá-lo
depois); e nos chips de tipo a primeira versão media só o preenchimento, não o fio de 1px, então Haxorus, Heracross,
Darkrai, Aggron e Ninetales Shiny aparecem com falhas de chip que o fio deles já resolvia. O "antes" exato dos chips
é o do teste de tokens.

## Antes e depois (teste de tokens)

126 pares falhavam antes das correções; 0 depois (1362 testes de contraste passando). Por grupo, antes:

| par | temas que falhavam |
|---|---|
| segmento inativo da barra de gerações (≥ 3) | 16 |
| ♂ e ♀ na ficha (≥ 4,5, sobre os dois fundos do card) | 8 temas escuros |
| borda do atalho "/" (toolbar e header) | 15 |
| contorno de foco da navegação (--accent no papel do header) | 6 (Serperior 1,00) |
| borda do campo (toolbar e header) | 10 |
| borda do botão no header | 4 |
| texto do atalho "/" no header | 2 (Wailord 3,91) |
| contorno dos chips de tipo (fill ou fio ≥ 3 com a superfície) | Groudon, Zoroark e Chandelure em 10–11 tipos; Electric e Ice em Smeargle, Wailord e Empoleon |

O texto de todos os 18 chips de tipo já passava de 4,5:1 em todos os temas: nenhuma cor de tipo precisou mudar.

## Tokens alterados (anterior → novo)

| token | onde | antes | depois |
|---|---|---|---|
| `--bar-bg` | derivado | (fundo fixo `bg-bg` no componente) | `var(--bg)` |
| `--bar-segment` | derivado | `--border` (`bg-line`) | `color-mix(--ink 55%, --bar-bg)` |
| `--bar-segment-past` | derivado | `--border-strong` (`bg-line-strong`) | `color-mix(--ink 75%, --bar-bg)` |
| `--field-border` | derivado; refeito na toolbar | `--header-ink` a 50% (`border-header-ink/50`) | `--header-ink` a 70% |
| `--control-border` | derivado; refeito na toolbar | `--header-ink` a 55% | `--header-ink` a 70% |
| `--kbd-text` | derivado; refeito na toolbar | `--header-ink` a 85% | `--header-ink` |
| `--kbd-border` | derivado; refeito na toolbar | `--header-ink` a 45% | `--header-ink` a 70% |
| `--gender-male` | derivado | `#4F6D8A` fixo no componente | `color-mix(#4f6d8a 55%, --ink)` |
| `--gender-female` | derivado | `#9E3D64` fixo no componente | `color-mix(#9e3d64 55%, --ink)` |
| `--chip-edge` | Groudon, Zoroark, Chandelure | `color-mix(--ink 24%, transparent)` | `color-mix(--ink 40%, --surface)` (como os outros temas escuros) |
| `--chip-edge-pale` | Smeargle, Wailord, Empoleon | (não definido) | `color-mix(--ink 55%, --surface)` (como os outros temas claros) |
| `--header-menu-stroke` | Wailord | 0,05 (fixo no CSS) | 0 |

Estilos (sem cor nova): foco dentro do header usa `--header-ink` (o `--accent` chega a ser a própria cor do header no
Serperior); bordas dos chips Todos/Favoritos/Histórico em `--border-strong` cheio (antes a 60%); legenda e contadores
da Pokédex em `--muted` cheio (antes a 80%); rótulos da barra de gerações com 13px; segmento desabilitado tracejado;
carimbo do cabeçalho e pills de forma da ficha com fundo liso (a trama de pontos e o grão do papel passavam atrás do
texto).

Item (e) do pedido: `--focus` (já existente, = `--accent-text`) passa de 3:1 sobre a página e os cards em todos os temas;
não precisou de token novo fora do header.

## Pares que dependem da paleta-base

Nenhum. Todos passaram só com tokens derivados e estilos.

## Logos (item 4)

As 16 `logo-reduzida-<tema>.png` não têm o subtítulo: só o emblema e "Smearglepedia". O subtítulo "guia de campo
competitivo" está na logo completa, `logo-<tema>.png` (todas as 16: aggron, chandelure, darkraishiny, empoleon,
groudon, haxorus, heracross, maushold, ninetalesshiny, pikachu, serperior, smeargle, staraptor, sylveon, wailord,
zoroark), que desde o header novo aparece com 64px de altura (52px de 1280 a 1339px) e fica ilegível. Reexportar
essas sem o subtítulo resolve; o código continua carregando os mesmos nomes.

## Prints

`prints/`: Pokédex em Smeargle, Serperior e Wailord (claros) e Groudon, Zoroark e Chandelure (escuros, com o fio claro
nos chips de tipo); proporção de gênero na ficha em Serperior e Groudon.

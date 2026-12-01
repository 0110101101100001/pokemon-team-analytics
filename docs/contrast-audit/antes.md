# Auditoria de contraste (antes)

2880 medições em 16 temas × 4 telas, a 1440px. Desabilitados não contam.
Fundos com textura, gradiente ou imagem: o texto é escondido, a página é fotografada e a razão é o pior caso atrás
das letras, desprezando o 1% de pixels mais extremos (antisserrilhado e grãos isolados); o menor pixel fica no JSON.

## Falhas por tema

| tema | falhas |
|---|---|
| smeargle | 14 |
| wailord | 21 |
| empoleon | 9 |
| groudon | 20 |
| zoroark | 20 |
| chandelure | 19 |
| serperior | 14 |
| pikachu | 8 |
| sylveon | 8 |
| haxorus | 19 |
| heracross | 19 |
| darkrai | 19 |
| aggron | 19 |
| ninetales-shiny | 19 |
| staraptor | 8 |
| maushold | 14 |

## Falhas

| tema | tela | tipo | elemento | seletor | cor | fundo | razão | exigido | status |
|---|---|---|---|---|---|---|---|---|---|
| smeargle | Pokédex | texto | · 1025 espécies e 133 formas até a 9ª ge | `span.text-brown/80` | #4d3c30/0.80 | #ede5d7 (textura) | 4.15 | 4.5 | FALHA |
| smeargle | Pokédex | texto | marca quem tem estatísticas de uso na Sm | `span.inline-flex.flex-wrap` | #4d3c30/0.80 | #f1eadc (textura) | 4.34 | 4.5 | FALHA |
| smeargle | Pokédex | interface | borda do campo | `input.h-11.w-full` | #3b2e25/0.50 | #fffaf0 | 2.87 | 3 | FALHA |
| smeargle | Pokédex | interface | borda do campo | `select.h-11.w-full` | #3b2e25/0.50 | #fffaf0 | 2.87 | 3 | FALHA |
| smeargle | Pokédex | interface | segmento da barra de gerações | `span.block.w-full` | #c9b08a | #f6f0e2 | 1.84 | 3 | FALHA |
| smeargle | Pokédex | interface | borda do chip de coleção | `button.inline-flex.h-11` | #74624d/0.60 | #f6f0e2 | 2.4 | 3 | FALHA |
| smeargle | Pokédex | interface | borda do atalho "/" | `kbd.pointer-events-none.absolute` | #3b2e25/0.45 | #fffaf0 | 2.53 | 3 | FALHA |
| wailord | Pokédex | texto | Referência | `span.whitespace-nowrap.leading-none` | #ffffff | #4c70a1 (textura) | 4.4 | 4.5 | FALHA |
| wailord | Pokédex | texto | · 1025 espécies e 133 formas até a 9ª ge | `span.text-brown/80` | #464946/0.80 | #e8ebed (textura) | 4.03 | 4.5 | FALHA |
| wailord | Pokédex | texto | marca quem tem estatísticas de uso na Sm | `span.inline-flex.flex-wrap` | #464946/0.80 | #eaeef2 (textura) | 4.15 | 4.5 | FALHA |
| wailord | Pokédex | interface | borda do campo | `input.h-11.w-full` | #1d2f45/0.50 | #fffdf6 | 2.95 | 3 | FALHA |
| wailord | Pokédex | interface | borda do campo | `select.h-11.w-full` | #1d2f45/0.50 | #fffdf6 | 2.95 | 3 | FALHA |
| wailord | Pokédex | interface | segmento da barra de gerações | `span.block.w-full` | #b4c8de | #eef4fa | 1.55 | 3 | FALHA |
| wailord | Pokédex | interface | borda do chip de coleção | `button.inline-flex.h-11` | #596c82/0.60 | #eef4fa | 2.33 | 3 | FALHA |
| wailord | Pokédex | interface | borda do atalho "/" | `kbd.pointer-events-none.absolute` | #1d2f45/0.45 | #fffdf6 | 2.59 | 3 | FALHA |
| empoleon | Pokédex | texto | · 1025 espécies e 133 formas até a 9ª ge | `span.text-brown/80` | #403f37/0.80 | #edeceb (textura) | 4.46 | 4.5 | FALHA |
| empoleon | Pokédex | interface | segmento da barra de gerações | `span.block.w-full` | #b8c2d6 | #f4f6fa | 1.66 | 3 | FALHA |
| empoleon | Pokédex | interface | borda do chip de coleção | `button.inline-flex.h-11` | #57657e/0.60 | #f4f6fa | 2.46 | 3 | FALHA |
| empoleon | Pokédex | interface | borda do atalho "/" | `kbd.pointer-events-none.absolute` | #172744/0.45 | #ffffff | 2.7 | 3 | FALHA |
| groudon | Pokédex | interface | segmento da barra de gerações | `span.block.w-full` | #55322a | #1a1210 | 1.65 | 3 | FALHA |
| groudon | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #2f1d18 | 2.5 | 3 | FALHA |
| groudon | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #2f1d18 | 1.93 | 3 | FALHA |
| groudon | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=fire]` | #b8402a | #2f1d18 | 2.9 | 3 | FALHA |
| groudon | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=water]` | #2f5f8a | #2f1d18 | 2.39 | 3 | FALHA |
| zoroark | Pokédex | interface | segmento da barra de gerações | `span.block.w-full` | #45424f | #17161b | 1.84 | 3 | FALHA |
| zoroark | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #2a2830 | 2.27 | 3 | FALHA |
| zoroark | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #2a2830 | 1.75 | 3 | FALHA |
| zoroark | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=fire]` | #b8402a | #2a2830 | 2.63 | 3 | FALHA |
| zoroark | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=water]` | #2f5f8a | #2a2830 | 2.16 | 3 | FALHA |
| chandelure | Pokédex | interface | segmento da barra de gerações | `span.block.w-full` | #3e3450 | #141118 | 1.61 | 3 | FALHA |
| chandelure | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #241e2c | 2.53 | 3 | FALHA |
| chandelure | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #241e2c | 1.95 | 3 | FALHA |
| chandelure | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=fire]` | #b8402a | #241e2c | 2.93 | 3 | FALHA |
| chandelure | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=water]` | #2f5f8a | #241e2c | 2.41 | 3 | FALHA |
| serperior | Pokédex | texto | · 1025 espécies e 133 formas até a 9ª ge | `span.text-brown/80` | #41461e/0.80 | #ecede0 (textura) | 4.21 | 4.5 | FALHA |
| serperior | Pokédex | texto | marca quem tem estatísticas de uso na Sm | `span.inline-flex.flex-wrap` | #41461e/0.80 | #eef0e7 (textura) | 4.34 | 4.5 | FALHA |
| serperior | Pokédex | interface | borda do campo | `input.h-11.w-full` | #1f3322/0.50 | #fffdf6 | 2.93 | 3 | FALHA |
| serperior | Pokédex | interface | borda do campo | `select.h-11.w-full` | #1f3322/0.50 | #fffdf6 | 2.93 | 3 | FALHA |
| serperior | Pokédex | interface | segmento da barra de gerações | `span.block.w-full` | #b9cfa9 | #f3f7ee | 1.54 | 3 | FALHA |
| serperior | Pokédex | interface | borda do chip de coleção | `button.inline-flex.h-11` | #5d7158/0.60 | #f3f7ee | 2.33 | 3 | FALHA |
| serperior | Pokédex | interface | borda do atalho "/" | `kbd.pointer-events-none.absolute` | #1f3322/0.45 | #fffdf6 | 2.58 | 3 | FALHA |
| pikachu | Pokédex | interface | segmento da barra de gerações | `span.block.w-full` | #dcbd4e | #fffbea | 1.77 | 3 | FALHA |
| pikachu | Pokédex | interface | borda do chip de coleção | `button.inline-flex.h-11` | #72612b/0.60 | #fffbea | 2.55 | 3 | FALHA |
| pikachu | Pokédex | interface | borda do atalho "/" | `kbd.pointer-events-none.absolute` | #2b2414/0.45 | #ffffff | 2.72 | 3 | FALHA |
| sylveon | Pokédex | interface | segmento da barra de gerações | `span.block.w-full` | #e3b2c6 | #fbf6f8 | 1.72 | 3 | FALHA |
| sylveon | Pokédex | interface | borda do chip de coleção | `button.inline-flex.h-11` | #7e5d6c/0.60 | #fbf6f8 | 2.45 | 3 | FALHA |
| sylveon | Pokédex | interface | borda do atalho "/" | `kbd.pointer-events-none.absolute` | #3a2430/0.45 | #ffffff | 2.65 | 3 | FALHA |
| haxorus | Pokédex | interface | segmento da barra de gerações | `span.block.w-full` | #4a4630 | #17160f | 1.91 | 3 | FALHA |
| haxorus | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #2b291f | 2.28 | 3 | FALHA |
| haxorus | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #2b291f | 1.75 | 3 | FALHA |
| haxorus | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=fire]` | #b8402a | #2b291f | 2.64 | 3 | FALHA |
| haxorus | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=water]` | #2f5f8a | #2b291f | 2.17 | 3 | FALHA |
| heracross | Pokédex | interface | segmento da barra de gerações | `span.block.w-full` | #34466b | #121828 | 1.88 | 3 | FALHA |
| heracross | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #1f2a43 | 2.23 | 3 | FALHA |
| heracross | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #1f2a43 | 1.72 | 3 | FALHA |
| heracross | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=fire]` | #b8402a | #1f2a43 | 2.59 | 3 | FALHA |
| heracross | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=water]` | #2f5f8a | #1f2a43 | 2.12 | 3 | FALHA |
| darkrai | Pokédex | interface | segmento da barra de gerações | `span.block.w-full` | #4a3866 | #1a1224 | 1.77 | 3 | FALHA |
| darkrai | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #2d2040 | 2.36 | 3 | FALHA |
| darkrai | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #2d2040 | 1.81 | 3 | FALHA |
| darkrai | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=fire]` | #b8402a | #2d2040 | 2.73 | 3 | FALHA |
| darkrai | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=water]` | #2f5f8a | #2d2040 | 2.24 | 3 | FALHA |
| aggron | Pokédex | interface | segmento da barra de gerações | `span.block.w-full` | #43484f | #121315 | 2.02 | 3 | FALHA |
| aggron | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #24272b | 2.34 | 3 | FALHA |
| aggron | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #24272b | 1.8 | 3 | FALHA |
| aggron | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=fire]` | #b8402a | #24272b | 2.72 | 3 | FALHA |
| aggron | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=water]` | #2f5f8a | #24272b | 2.23 | 3 | FALHA |
| ninetales-shiny | Pokédex | interface | segmento da barra de gerações | `span.block.w-full` | #4a4758 | #17161e | 1.99 | 3 | FALHA |
| ninetales-shiny | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #2a2834 | 2.26 | 3 | FALHA |
| ninetales-shiny | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #2a2834 | 1.74 | 3 | FALHA |
| ninetales-shiny | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=fire]` | #b8402a | #2a2834 | 2.62 | 3 | FALHA |
| ninetales-shiny | Pokédex | interface | fundo do chip de tipo | `span.type-chip[data-type=water]` | #2f5f8a | #2a2834 | 2.15 | 3 | FALHA |
| staraptor | Pokédex | interface | segmento da barra de gerações | `span.block.w-full` | #c9c9cc | #f4f4f2 | 1.5 | 3 | FALHA |
| staraptor | Pokédex | interface | borda do chip de coleção | `button.inline-flex.h-11` | #656568/0.60 | #f4f4f2 | 2.43 | 3 | FALHA |
| staraptor | Pokédex | interface | borda do atalho "/" | `kbd.pointer-events-none.absolute` | #222226/0.45 | #ffffff | 2.76 | 3 | FALHA |
| maushold | Pokédex | texto | · 1025 espécies e 133 formas até a 9ª ge | `span.text-brown/80` | #484245/0.80 | #f1edeb (textura) | 4.15 | 4.5 | FALHA |
| maushold | Pokédex | texto | marca quem tem estatísticas de uso na Sm | `span.inline-flex.flex-wrap` | #484245/0.80 | #f5f1ef (textura) | 4.3 | 4.5 | FALHA |
| maushold | Pokédex | interface | borda do campo | `input.h-11.w-full` | #3a3234/0.50 | #ffffff | 2.83 | 3 | FALHA |
| maushold | Pokédex | interface | borda do campo | `select.h-11.w-full` | #3a3234/0.50 | #ffffff | 2.83 | 3 | FALHA |
| maushold | Pokédex | interface | segmento da barra de gerações | `span.block.w-full` | #ddd3cf | #fbf8f6 | 1.39 | 3 | FALHA |
| maushold | Pokédex | interface | borda do chip de coleção | `button.inline-flex.h-11` | #7b7272/0.60 | #fbf8f6 | 2.22 | 3 | FALHA |
| maushold | Pokédex | interface | borda do atalho "/" | `kbd.pointer-events-none.absolute` | #3a3234/0.45 | #ffffff | 2.5 | 3 | FALHA |
| groudon | Ficha do Pokémon | texto | Base | `button.cursor-pointer.px-3` | #e25f45 | #34221c (textura) | 4.15 | 4.5 | FALHA |
| groudon | Ficha do Pokémon | texto | ♂ 87,5% | `span` | #4f6d8a | #301d18 (textura) | 2.92 | 4.5 | FALHA |
| groudon | Ficha do Pokémon | texto | ♀ 12,5% | `span` | #9e3d64 | #301d18 (textura) | 2.48 | 4.5 | FALHA |
| groudon | Ficha do Pokémon | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #2f1d18 | 2.5 | 3 | FALHA |
| groudon | Ficha do Pokémon | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #2f1d18 | 1.93 | 3 | FALHA |
| zoroark | Ficha do Pokémon | texto | Base | `button.cursor-pointer.px-3` | #df6d7d | #2f2c33 (textura) | 4.19 | 4.5 | FALHA |
| zoroark | Ficha do Pokémon | texto | ♂ 87,5% | `span` | #4f6d8a | #2b2830 (textura) | 2.65 | 4.5 | FALHA |
| zoroark | Ficha do Pokémon | texto | ♀ 12,5% | `span` | #9e3d64 | #2b2830 (textura) | 2.25 | 4.5 | FALHA |
| zoroark | Ficha do Pokémon | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #2a2830 | 2.27 | 3 | FALHA |
| zoroark | Ficha do Pokémon | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #2a2830 | 1.75 | 3 | FALHA |
| chandelure | Ficha do Pokémon | texto | ♂ 87,5% | `span` | #4f6d8a | #251f2c (textura) | 2.96 | 4.5 | FALHA |
| chandelure | Ficha do Pokémon | texto | ♀ 12,5% | `span` | #9e3d64 | #251f2c (textura) | 2.51 | 4.5 | FALHA |
| chandelure | Ficha do Pokémon | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #241e2c | 2.53 | 3 | FALHA |
| chandelure | Ficha do Pokémon | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #241e2c | 1.95 | 3 | FALHA |
| haxorus | Ficha do Pokémon | texto | ♂ 87,5% | `span` | #4f6d8a | #2b2a20 (textura) | 2.66 | 4.5 | FALHA |
| haxorus | Ficha do Pokémon | texto | ♀ 12,5% | `span` | #9e3d64 | #2b2a20 (textura) | 2.27 | 4.5 | FALHA |
| haxorus | Ficha do Pokémon | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #2b291f | 2.28 | 3 | FALHA |
| haxorus | Ficha do Pokémon | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #2b291f | 1.75 | 3 | FALHA |
| heracross | Ficha do Pokémon | texto | ♂ 87,5% | `span` | #4f6d8a | #202b44 (textura) | 2.6 | 4.5 | FALHA |
| heracross | Ficha do Pokémon | texto | ♀ 12,5% | `span` | #9e3d64 | #202b44 (textura) | 2.21 | 4.5 | FALHA |
| heracross | Ficha do Pokémon | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #1f2a43 | 2.23 | 3 | FALHA |
| heracross | Ficha do Pokémon | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #1f2a43 | 1.72 | 3 | FALHA |
| darkrai | Ficha do Pokémon | texto | ♂ 87,5% | `span` | #4f6d8a | #2e2140 (textura) | 2.74 | 4.5 | FALHA |
| darkrai | Ficha do Pokémon | texto | ♀ 12,5% | `span` | #9e3d64 | #2e2140 (textura) | 2.35 | 4.5 | FALHA |
| darkrai | Ficha do Pokémon | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #2d2040 | 2.36 | 3 | FALHA |
| darkrai | Ficha do Pokémon | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #2d2040 | 1.81 | 3 | FALHA |
| aggron | Ficha do Pokémon | texto | ♂ 87,5% | `span` | #4f6d8a | #25272b (textura) | 2.74 | 4.5 | FALHA |
| aggron | Ficha do Pokémon | texto | ♀ 12,5% | `span` | #9e3d64 | #25272b (textura) | 2.33 | 4.5 | FALHA |
| aggron | Ficha do Pokémon | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #24272b | 2.34 | 3 | FALHA |
| aggron | Ficha do Pokémon | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #24272b | 1.8 | 3 | FALHA |
| ninetales-shiny | Ficha do Pokémon | texto | ♂ 87,5% | `span` | #4f6d8a | #2b2835 (textura) | 2.63 | 4.5 | FALHA |
| ninetales-shiny | Ficha do Pokémon | texto | ♀ 12,5% | `span` | #9e3d64 | #2b2835 (textura) | 2.24 | 4.5 | FALHA |
| ninetales-shiny | Ficha do Pokémon | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #2a2834 | 2.26 | 3 | FALHA |
| ninetales-shiny | Ficha do Pokémon | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #2a2834 | 1.74 | 3 | FALHA |
| smeargle | Calculadora | texto | Entre na sua conta para puxar os times q | `p.font-reading.text-sm` | #4d3c30 | #c9c1b7 (textura) | 1.19 | 4.5 | FALHA |
| smeargle | Calculadora | texto | Entre na sua conta | `button.cursor-pointer.font-semibold` | #60554b | #c9c1b7 (textura) | 1.17 | 4.5 | FALHA |
| wailord | Calculadora | texto | Pokédex | `span.hidden.whitespace-nowrap` | #ffffff | #4b70a0 (textura) | 4.4 | 4.5 | FALHA |
| wailord | Calculadora | texto | Referência | `span.whitespace-nowrap.leading-none` | #ffffff | #4c70a1 (textura) | 4.4 | 4.5 | FALHA |
| wailord | Calculadora | texto | Fórmula da Gen 5+ · batalhas simples | `span.inline-flex.items-center` | #6e6248 | #e3ecf0 (textura) | 4.49 | 4.5 | FALHA |
| wailord | Calculadora | texto | Entre na sua conta para puxar os times q | `p.font-reading.text-sm` | #464946 | #c3c6c7 (textura) | 1.18 | 4.5 | FALHA |
| wailord | Calculadora | texto | Entre na sua conta | `button.cursor-pointer.font-semibold` | #475669 | #c3c6c7 (textura) | 1.01 | 4.5 | FALHA |
| empoleon | Calculadora | texto | Entre na sua conta para puxar os times q | `p.font-reading.text-sm` | #403f37 | #c2c5cc (textura) | 1.25 | 4.5 | FALHA |
| empoleon | Calculadora | texto | Entre na sua conta | `button.cursor-pointer.font-semibold` | #435068 | #c2c5cc (textura) | 1.01 | 4.5 | FALHA |
| groudon | Calculadora | texto | Entre na sua conta para puxar os times q | `p.font-reading.text-sm` | #f1d6b5 | #372a25 (textura) | 1.16 | 4.5 | FALHA |
| groudon | Calculadora | texto | Entre na sua conta | `button.cursor-pointer.font-semibold` | #c7bdb9 | #372a25 (textura) | 1.53 | 4.5 | FALHA |
| zoroark | Calculadora | texto | Entre na sua conta para puxar os times q | `p.font-reading.text-sm` | #bcdfe3 | #333136 (textura) | 1.2 | 4.5 | FALHA |
| zoroark | Calculadora | texto | Entre na sua conta | `button.cursor-pointer.font-semibold` | #c1c0c5 | #333136 (textura) | 1.52 | 4.5 | FALHA |
| chandelure | Calculadora | texto | Entre na sua conta para puxar os times q | `p.font-reading.text-sm` | #eddfca | #302a34 (textura) | 1.11 | 4.5 | FALHA |
| chandelure | Calculadora | texto | Entre na sua conta | `button.cursor-pointer.font-semibold` | #c3bfc9 | #302a34 (textura) | 1.53 | 4.5 | FALHA |
| serperior | Calculadora | texto | Entre na sua conta para puxar os times q | `p.font-reading.text-sm` | #41461e | #c4c7bd (textura) | 1.28 | 4.5 | FALHA |
| serperior | Calculadora | texto | Entre na sua conta | `button.cursor-pointer.font-semibold` | #495a4b | #c4c7bd (textura) | 1 | 4.5 | FALHA |
| pikachu | Calculadora | texto | Entre na sua conta para puxar os times q | `p.font-reading.text-sm` | #2b2414 | #c8c5bf (textura) | 1 | 4.5 | FALHA |
| pikachu | Calculadora | texto | Entre na sua conta | `button.cursor-pointer.font-semibold` | #554f3f | #c8c5bf (textura) | 1 | 4.5 | FALHA |
| sylveon | Calculadora | texto | Entre na sua conta para puxar os times q | `p.font-reading.text-sm` | #363652 | #cbc5c7 (textura) | 1.22 | 4.5 | FALHA |
| sylveon | Calculadora | texto | Entre na sua conta | `button.cursor-pointer.font-semibold` | #614e58 | #cbc5c7 (textura) | 1 | 4.5 | FALHA |
| haxorus | Calculadora | texto | Entre na sua conta para puxar os times q | `p.font-reading.text-sm` | #e6bdaf | #343229 (textura) | 1.44 | 4.5 | FALHA |
| haxorus | Calculadora | texto | Entre na sua conta | `button.cursor-pointer.font-semibold` | #c4c1b4 | #343229 (textura) | 1.52 | 4.5 | FALHA |
| heracross | Calculadora | texto | Entre na sua conta para puxar os times q | `p.font-reading.text-sm` | #eae3c7 | #2c3344 (textura) | 1.1 | 4.5 | FALHA |
| heracross | Calculadora | texto | Entre na sua conta | `button.cursor-pointer.font-semibold` | #bdc2ce | #2c3344 (textura) | 1.51 | 4.5 | FALHA |
| darkrai | Calculadora | texto | Entre na sua conta para puxar os times q | `p.font-reading.text-sm` | #eabece | #362b42 (textura) | 1.38 | 4.5 | FALHA |
| darkrai | Calculadora | texto | Entre na sua conta | `button.cursor-pointer.font-semibold` | #c4becb | #362b42 (textura) | 1.52 | 4.5 | FALHA |
| aggron | Calculadora | texto | Entre na sua conta para puxar os times q | `p.font-reading.text-sm` | #e1e4e8 | #2f3033 (textura) | 1.09 | 4.5 | FALHA |
| aggron | Calculadora | texto | Entre na sua conta | `button.cursor-pointer.font-semibold` | #c0c2c4 | #2f3033 (textura) | 1.53 | 4.5 | FALHA |
| ninetales-shiny | Calculadora | texto | Entre na sua conta para puxar os times q | `p.font-reading.text-sm` | #ecc2ce | #34313a (textura) | 1.39 | 4.5 | FALHA |
| ninetales-shiny | Calculadora | texto | Entre na sua conta | `button.cursor-pointer.font-semibold` | #c5c4ca | #34313a (textura) | 1.52 | 4.5 | FALHA |
| staraptor | Calculadora | texto | Entre na sua conta para puxar os times q | `p.font-reading.text-sm` | #4f292c | #c5c4c4 (textura) | 1.27 | 4.5 | FALHA |
| staraptor | Calculadora | texto | Entre na sua conta | `button.cursor-pointer.font-semibold` | #4c4c4f | #c5c4c4 (textura) | 1.01 | 4.5 | FALHA |
| maushold | Calculadora | texto | Entre na sua conta para puxar os times q | `p.font-reading.text-sm` | #484245 | #cbc8c8 (textura) | 1.27 | 4.5 | FALHA |
| maushold | Calculadora | texto | Entre na sua conta | `button.cursor-pointer.font-semibold` | #615a5b | #cbc8c8 (textura) | 1.01 | 4.5 | FALHA |
| smeargle | Liga | interface | borda do campo | `input.h-11.w-full` | #3b2e25/0.50 | #fffaf0 | 2.87 | 3 | FALHA |
| smeargle | Liga | interface | borda do campo | `select.h-11.w-full` | #3b2e25/0.50 | #fffaf0 | 2.87 | 3 | FALHA |
| smeargle | Liga | interface | segmento da barra de gerações | `span.block.w-full` | #c9b08a | #f6f0e2 | 1.84 | 3 | FALHA |
| smeargle | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=electric]` | #c9a227 | #fffaf0 | 2.33 | 3 | FALHA |
| smeargle | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=ice]` | #6fa3a8 | #fffaf0 | 2.7 | 3 | FALHA |
| wailord | Liga | texto | Pokédex | `span.hidden.whitespace-nowrap` | #ffffff | #4b70a1 (textura) | 4.41 | 4.5 | FALHA |
| wailord | Liga | texto | Referência | `span.whitespace-nowrap.leading-none` | #ffffff | #4c70a1 (textura) | 4.4 | 4.5 | FALHA |
| wailord | Liga | texto | Toque em um card para ver os times | `span.inline-flex.items-center` | #6e6248 | #eae8ee (textura) | 4.42 | 4.5 | FALHA |
| wailord | Liga | interface | borda do campo | `input.h-11.w-full` | #1d2f45/0.50 | #fffdf6 | 2.95 | 3 | FALHA |
| wailord | Liga | interface | borda do campo | `select.h-11.w-full` | #1d2f45/0.50 | #fffdf6 | 2.95 | 3 | FALHA |
| wailord | Liga | interface | segmento da barra de gerações | `span.block.w-full` | #b4c8de | #eef4fa | 1.55 | 3 | FALHA |
| wailord | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=electric]` | #c9a227 | #fffdf6 | 2.38 | 3 | FALHA |
| wailord | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=ice]` | #6fa3a8 | #fffdf6 | 2.76 | 3 | FALHA |
| empoleon | Liga | interface | segmento da barra de gerações | `span.block.w-full` | #b8c2d6 | #f4f6fa | 1.66 | 3 | FALHA |
| empoleon | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=electric]` | #c9a227 | #ffffff | 2.42 | 3 | FALHA |
| empoleon | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=ice]` | #6fa3a8 | #ffffff | 2.81 | 3 | FALHA |
| groudon | Liga | interface | segmento da barra de gerações | `span.block.w-full` | #55322a | #1a1210 | 1.65 | 3 | FALHA |
| groudon | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=rock]` | #78684d | #2f1d18 | 2.97 | 3 | FALHA |
| groudon | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=water]` | #2f5f8a | #2f1d18 | 2.39 | 3 | FALHA |
| groudon | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #2f1d18 | 2.5 | 3 | FALHA |
| groudon | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #2f1d18 | 1.93 | 3 | FALHA |
| groudon | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=psychic]` | #a74b70 | #2f1d18 | 2.96 | 3 | FALHA |
| groudon | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=fire]` | #b8402a | #2f1d18 | 2.9 | 3 | FALHA |
| groudon | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=fighting]` | #7a3b2e | #2f1d18 | 1.9 | 3 | FALHA |
| zoroark | Liga | interface | segmento da barra de gerações | `span.block.w-full` | #45424f | #17161b | 1.84 | 3 | FALHA |
| zoroark | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=rock]` | #78684d | #2a2830 | 2.69 | 3 | FALHA |
| zoroark | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=water]` | #2f5f8a | #2a2830 | 2.16 | 3 | FALHA |
| zoroark | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #2a2830 | 2.27 | 3 | FALHA |
| zoroark | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #2a2830 | 1.75 | 3 | FALHA |
| zoroark | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=psychic]` | #a74b70 | #2a2830 | 2.69 | 3 | FALHA |
| zoroark | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=fire]` | #b8402a | #2a2830 | 2.63 | 3 | FALHA |
| zoroark | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=fighting]` | #7a3b2e | #2a2830 | 1.73 | 3 | FALHA |
| chandelure | Liga | interface | segmento da barra de gerações | `span.block.w-full` | #3e3450 | #141118 | 1.61 | 3 | FALHA |
| chandelure | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=rock]` | #78684d | #241e2c | 3 | 3 | FALHA |
| chandelure | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=water]` | #2f5f8a | #241e2c | 2.41 | 3 | FALHA |
| chandelure | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #241e2c | 2.53 | 3 | FALHA |
| chandelure | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #241e2c | 1.95 | 3 | FALHA |
| chandelure | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=psychic]` | #a74b70 | #241e2c | 2.99 | 3 | FALHA |
| chandelure | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=fire]` | #b8402a | #241e2c | 2.93 | 3 | FALHA |
| chandelure | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=fighting]` | #7a3b2e | #241e2c | 1.92 | 3 | FALHA |
| serperior | Liga | interface | borda do campo | `input.h-11.w-full` | #1f3322/0.50 | #fffdf6 | 2.93 | 3 | FALHA |
| serperior | Liga | interface | borda do campo | `select.h-11.w-full` | #1f3322/0.50 | #fffdf6 | 2.93 | 3 | FALHA |
| serperior | Liga | interface | segmento da barra de gerações | `span.block.w-full` | #b9cfa9 | #f3f7ee | 1.54 | 3 | FALHA |
| serperior | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=electric]` | #c9a227 | #fffdf6 | 2.38 | 3 | FALHA |
| serperior | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=ice]` | #6fa3a8 | #fffdf6 | 2.76 | 3 | FALHA |
| pikachu | Liga | interface | segmento da barra de gerações | `span.block.w-full` | #dcbd4e | #fffbea | 1.77 | 3 | FALHA |
| pikachu | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=electric]` | #c9a227 | #ffffff | 2.42 | 3 | FALHA |
| pikachu | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=ice]` | #6fa3a8 | #ffffff | 2.81 | 3 | FALHA |
| sylveon | Liga | interface | segmento da barra de gerações | `span.block.w-full` | #e3b2c6 | #fbf6f8 | 1.72 | 3 | FALHA |
| sylveon | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=electric]` | #c9a227 | #ffffff | 2.42 | 3 | FALHA |
| sylveon | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=ice]` | #6fa3a8 | #ffffff | 2.81 | 3 | FALHA |
| haxorus | Liga | interface | segmento da barra de gerações | `span.block.w-full` | #4a4630 | #17160f | 1.91 | 3 | FALHA |
| haxorus | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=rock]` | #78684d | #2b291f | 2.7 | 3 | FALHA |
| haxorus | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=water]` | #2f5f8a | #2b291f | 2.17 | 3 | FALHA |
| haxorus | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #2b291f | 2.28 | 3 | FALHA |
| haxorus | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #2b291f | 1.75 | 3 | FALHA |
| haxorus | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=psychic]` | #a74b70 | #2b291f | 2.7 | 3 | FALHA |
| haxorus | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=fire]` | #b8402a | #2b291f | 2.64 | 3 | FALHA |
| haxorus | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=fighting]` | #7a3b2e | #2b291f | 1.73 | 3 | FALHA |
| heracross | Liga | interface | segmento da barra de gerações | `span.block.w-full` | #34466b | #121828 | 1.88 | 3 | FALHA |
| heracross | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=rock]` | #78684d | #1f2a43 | 2.64 | 3 | FALHA |
| heracross | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=water]` | #2f5f8a | #1f2a43 | 2.12 | 3 | FALHA |
| heracross | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #1f2a43 | 2.23 | 3 | FALHA |
| heracross | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #1f2a43 | 1.72 | 3 | FALHA |
| heracross | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=psychic]` | #a74b70 | #1f2a43 | 2.64 | 3 | FALHA |
| heracross | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=fire]` | #b8402a | #1f2a43 | 2.59 | 3 | FALHA |
| heracross | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=fighting]` | #7a3b2e | #1f2a43 | 1.7 | 3 | FALHA |
| darkrai | Liga | interface | segmento da barra de gerações | `span.block.w-full` | #4a3866 | #1a1224 | 1.77 | 3 | FALHA |
| darkrai | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=rock]` | #78684d | #2d2040 | 2.79 | 3 | FALHA |
| darkrai | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=water]` | #2f5f8a | #2d2040 | 2.24 | 3 | FALHA |
| darkrai | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #2d2040 | 2.36 | 3 | FALHA |
| darkrai | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #2d2040 | 1.81 | 3 | FALHA |
| darkrai | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=psychic]` | #a74b70 | #2d2040 | 2.79 | 3 | FALHA |
| darkrai | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=fire]` | #b8402a | #2d2040 | 2.73 | 3 | FALHA |
| darkrai | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=fighting]` | #7a3b2e | #2d2040 | 1.79 | 3 | FALHA |
| aggron | Liga | interface | segmento da barra de gerações | `span.block.w-full` | #43484f | #121315 | 2.02 | 3 | FALHA |
| aggron | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=rock]` | #78684d | #24272b | 2.78 | 3 | FALHA |
| aggron | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=water]` | #2f5f8a | #24272b | 2.23 | 3 | FALHA |
| aggron | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #24272b | 2.34 | 3 | FALHA |
| aggron | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #24272b | 1.8 | 3 | FALHA |
| aggron | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=psychic]` | #a74b70 | #24272b | 2.77 | 3 | FALHA |
| aggron | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=fire]` | #b8402a | #24272b | 2.72 | 3 | FALHA |
| aggron | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=fighting]` | #7a3b2e | #24272b | 1.78 | 3 | FALHA |
| ninetales-shiny | Liga | interface | segmento da barra de gerações | `span.block.w-full` | #4a4758 | #17161e | 1.99 | 3 | FALHA |
| ninetales-shiny | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=rock]` | #78684d | #2a2834 | 2.68 | 3 | FALHA |
| ninetales-shiny | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=water]` | #2f5f8a | #2a2834 | 2.15 | 3 | FALHA |
| ninetales-shiny | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=grass]` | #56643a | #2a2834 | 2.26 | 3 | FALHA |
| ninetales-shiny | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=poison]` | #6b3a7d | #2a2834 | 1.74 | 3 | FALHA |
| ninetales-shiny | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=psychic]` | #a74b70 | #2a2834 | 2.68 | 3 | FALHA |
| ninetales-shiny | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=fire]` | #b8402a | #2a2834 | 2.62 | 3 | FALHA |
| ninetales-shiny | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=fighting]` | #7a3b2e | #2a2834 | 1.72 | 3 | FALHA |
| staraptor | Liga | interface | segmento da barra de gerações | `span.block.w-full` | #c9c9cc | #f4f4f2 | 1.5 | 3 | FALHA |
| staraptor | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=electric]` | #c9a227 | #ffffff | 2.42 | 3 | FALHA |
| staraptor | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=ice]` | #6fa3a8 | #ffffff | 2.81 | 3 | FALHA |
| maushold | Liga | interface | borda do campo | `input.h-11.w-full` | #3a3234/0.50 | #ffffff | 2.83 | 3 | FALHA |
| maushold | Liga | interface | borda do campo | `select.h-11.w-full` | #3a3234/0.50 | #ffffff | 2.83 | 3 | FALHA |
| maushold | Liga | interface | segmento da barra de gerações | `span.block.w-full` | #ddd3cf | #fbf8f6 | 1.39 | 3 | FALHA |
| maushold | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=electric]` | #c9a227 | #ffffff | 2.42 | 3 | FALHA |
| maushold | Liga | interface | fundo do chip de tipo | `span.type-chip[data-type=ice]` | #6fa3a8 | #ffffff | 2.81 | 3 | FALHA |

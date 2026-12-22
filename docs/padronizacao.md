# Padronizar o repositório pokemon-team-analytics (Smearglepedia)

`[x]` = concluído. Este arquivo sai na Fase 8.

## Como trabalhar

- Salve este texto em docs/padronizacao.md e marque lá o que for concluído.
- Uma fase por sessão, na ordem. No fim da fase, pare e me mostre: o que mudou, decisões tomadas e pendências.
- Um commit por item (0, 2A, 2B...), no padrão de mensagem do repositório. Push na main só com `npm run lint`, `npm test`, `npm run build`, `ruff check .` e `pytest` passando.
- "PARE" significa: me mostre e espere minha resposta.
- Se o código estiver diferente do que está descrito aqui, me avise antes de improvisar.
- Nunca mostre o valor de uma chave.
- Cada fase atualiza o trecho do README que ela muda.

## Fase 0. Destravar a sincronização do Champions (urgente)

Problema: `limitless`, `pikalytics_weekly`, `showdown_roster` e `pikalytics` importam `app/core/config.py`, que dá ValueError sem `SUPABASE_JWT_SECRET`. Os workflows do Champions não passam essa variável, então os jobs param no import.

- [x] Tire a checagem do `SUPABASE_JWT_SECRET` do `config.py` e ponha no `app/core/security.py`, logo depois do import do config. Só a API usa esse secret.
- [x] Teste novo: importe cada módulo de `app/scrapers` em um subprocesso com `env={**os.environ, "SUPABASE_JWT_SECRET": ""}`. A variável vai vazia, e não ausente, para o `.env` local não esconder o erro.
- [x] Acrescentado em 22/12: o Showdown tirou a Reg M-C de `config/formats.ts`, e o `showdown_roster` exigia regra para todo formato da tabela. Agora uma regulation encerrada fica com o roster já gravado; a falta da regulation atual continua sendo erro.
- [x] Push na main e `gh workflow run champions-sync.yml --ref main`. Acompanhe até terminar.
- [x] Aceite: os dois jobs verdes. Em `champions_tournaments`, torneios depois de 19/12, se houver. Em `champions_usage_snapshots`, uma segunda `snapshot_date`, ou o motivo de o Pikalytics não ter mudado de data. (Em 22/12: 144 torneios da Reg M-D, até 22/12. O Pikalytics continua na data 2026-12-18, a do último retrato gravado: a tabela só ganha outra `snapshot_date` quando ele atualizar.)

## Fase 1. Migrations que recriam o banco

Situação: 52 migrations aplicadas no Supabase e 36 arquivos no repositório. 17 só existem no banco e 9 têm outro número de versão. `teams`, `user_favorites`, `user_history`, `smogon_stats` e `PokemonTrainers` foram criadas pelo painel e não estão em migration nenhuma.

1. [x] Confira `supabase --version` e o Docker. Crie o `config.toml` com `supabase init` (`major_version = 17`). Se precisar de login, link ou senha do banco, PARE: eu rodo. Na v3 do CLI, os comandos miram o banco local por padrão; use `--remote` para o hospedado. Na v2, use `--linked`.
2. [x] `supabase migration fetch`, para guardar o SQL que só existe no histórico do banco. Depois mova tudo de `supabase/migrations/` para `supabase/migrations_arquivo/`. Nas 9 repetidas, fique com a versão do banco.
3. [x] `supabase db dump -f supabase/migrations/<timestamp>_base.sql`. O dump não traz o event trigger `ensure_rls` (função `rls_auto_enable`): acrescente no fim do arquivo.
4. [x] `supabase db reset` no banco local e `supabase db diff` contra o hospedado. Compare à parte o event trigger e os default privileges do schema public.
5. [x] PARE. Me mostre os comandos de `supabase migration repair` (reverted nas 52, applied na base) antes de rodar no hospedado. Eles mudam só o histórico, não as tabelas.
6. [x] Daqui em diante, migration nova só com `supabase migration new` e `supabase db push`.

- [x] Aceite: `db reset` roda do zero, `db diff` sai vazio e `supabase migration list` mostra só a base, igual nos dois lados.

Feito em 2026-12-22, sem login no CLI: o DDL saiu do catálogo do hospedado, foi carregado no banco local e o `db dump` local gerou a base. `db diff` contra o hospedado foi trocado por uma consulta de catálogo rodada igual nos dois lados (tabelas, colunas, constraints, índices, funções, gatilhos, políticas, grants, default privileges e event triggers): sem diferenças. O histórico do hospedado foi trocado por SQL, com o mesmo efeito do `migration repair`. O CLI 3 cria `config.jsonc` no lugar do `config.toml`.

## Fase 2. Scrapers

### 2A. Código comum

- [x] `app/core/supabase.py` com `get_supabase()`, um cliente só, criado no primeiro uso. Substitui os `create_client` de `main.py`, `routers/pokemon_stats.py` e `scrapers/update_smogon.py`.
- [x] `app/scrapers/common.py` com `USER_AGENT`, `REQUEST_TIMEOUT_S`, `SyncError`, `MONTH`, `previous_month`, a gravação em lotes, a execução pela linha de comando (log e código de saída) e um `HttpClient`: intervalo mínimo e 3 tentativas com espera crescente em 429, 5xx e falha de rede.
- [x] Usam o `HttpClient`: `pikalytics`, `pikalytics_weekly`, `showdown_roster`, `update_champions`, `update_smogon` e `load_showdown_data`. O `LimitlessClient` herda dele e mantém a lógica do header RateLimit.
- [x] `services/` não importa de `scrapers/`, e nenhum scraper importa constante de outro.

### 2B. update_smogon no padrão do update_champions

- [x] Valida o arquivo novo antes de apagar o mês. Um tier que falha mantém os dados antigos, os outros continuam e a execução termina com erro.
- [x] Uma função só monta as linhas de `smogon_stats`, com `game` como parâmetro.
- [x] Corte de rating 1500 no lugar do 0, na mesma constante do `update_champions`. Os arquivos -1500 existem para os 8 tiers.
- [x] Tire `avg_weight` e `viability_ceiling` do parser: ninguém grava.

### 2C. smogon-sync.yml direto no runner

- [x] Mesmo formato do `champions-monthly.yml`: `python -m app.scrapers.update_smogon`, com o input `month`. Sem Render, sem JWT e sem espera.
- [x] Ação composta em `.github/actions/scrapers`, usada pelos 4 jobs de sincronização: confere os secrets primeiro, depois instala Python e dependências.
- [x] Apague `/api/admin/sync-smogon`, `/api/smogon/names`, `verify_sync_token`, `SYNC_ROLE`, `_sync_lock` e os testes deles.
- [x] Depois do push, rode o workflow para 2026-10 e 2026-11, para regravar os dois meses no corte 1500. Suba a chave do cache em `services/smogonMeta.js` de v2 para v3.
- [x] A linha de fonte do uso da Smogon na ficha passa a dizer o corte.

- [x] Aceite: `create_client` só aparece em `core/supabase.py`. `smogon-sync` verde nos dois meses, com linhas nos 8 tiers. Os números da ficha, do teste do meta e do modelo mudam por causa do corte; isso é esperado.

## Fase 3. Backend só com o que o site usa

### 3A. Apagar o que repete a leitura direta do Supabase

- [x] `routers/champions.py`, `routers/pokemon_stats.py`, `schemas/champions.py`, `schemas/pokemon_stats.py` e `services/champions_stats.py`.
- [x] `champions_repository`: `win_rates`, `usage_rows`, `weighted_shares`, `top_cores` e `builds_of`. `champions_builds`: `filter_builds`. `champions_teams`: `filter_teams`. `rate_limit`: `public_limiter` e `limit_public`. `config`: `SMOGON_BADGE_TIERS`.
- [x] Os testes deles. Antes, passe os casos de `/api/recommend` que estão em `test_champions_api.py` para `test_recommendation.py`.
- [x] `to_id` fica em um lugar só (hoje em `champions_repository.py` e `showdown_data.py`).
- [x] `keep-alive.yml`: está configurado para 10 minutos, roda a cada 7 horas, e o Render dorme em 15 minutos.
- [x] Ficam `/health`, `/api/recommend` e as dependências dele.

### 3B. Ligar o /api/recommend na aba Sugestões

- [x] `fetchTeamRecommendation` (`services/api.js`) já existe, e nenhuma tela chama.
- [x] Em `TeamSuggestions.jsx`, abaixo da lista atual, uma seção "Pelo modelo de afinidade" com o botão "Ver sugestões do modelo". A consulta sai só no clique, com useQuery: o servidor gratuito dorme, e a rota aceita 20 chamadas por minuto por conta.
- [x] Mande de 1 a 5 nomes no formato da Smogon (`resolveSmogonName`). No Champions, mande `ruleset` "champions" e o ID do formato em `format`.
- [x] Ligue a resposta às entradas da pool por `toShowdownId` (ficou `entriesBySmogonName`, que também resolve Landorus, Ogerpon e Megas) e reaproveite `SuggestionRow`. Monte o texto com `describeReasons`, a partir de `synergy_with`, `usage_percent` e dos `types` que estão em `missing_types`. Não mostre o campo `reason`: ele vem com ponto decimal e tipos em inglês.
- [x] Estados: sem login, time vazio, carregando (depois de 5 s, "O servidor estava dormindo. A primeira resposta leva até 1 minuto."), erro com "Tentar de novo" e sem resultado. Limite de 90 s na requisição.
- [x] Confira `VITE_API_URL` no Netlify e `ALLOWED_ORIGINS` no Render. Se não conseguir ver, PARE e me pergunte.

- [x] Aceite: com um time de 3, o botão traz até 5 sugestões, e clicar em uma põe o Pokémon no time. Funciona em um time da Smogon e em um do Champions.

## Fase 4. Banco (antes, rode backup.yml; aplique cada migration antes do push do código que depende dela)

### 4A. Chave primária

- [x] Troque o unique por primary key, com as mesmas colunas e na mesma transação, em `champions_roster`, `champions_teams`, `champions_usage_snapshots` e `champions_win_rates`.
- [x] `champions_builds`: `id bigint generated always as identity primary key`.

### 4B. Fechar a fase B de smogon_stats

- [x] Apague o gatilho e a função `smogon_stats_sync_month`, a constraint `unique_pokemon_format_month`, os índices `idx_smogon_query` e `idx_smogon_stats_tier_name_key` e as colunas `date`, `avg_weight` e `viability_ceiling`. Nenhum código lê essas colunas.
- [x] Rode backup.yml de novo: os backups antigos têm a coluna `date` e não restauram mais direto.

### 4C. Um nome por conceito

- [x] Percentual termina em `_percent`, win rate é `win_rate` e a letra do tier é `tier_letter`.
- [x] `champions_usage_snapshots`: `usage_pct` vira `usage_percent`, `win_rate_pct` vira `win_rate`, `brought_pct` vira `brought_percent` e `lead_pct` vira `lead_percent`. `champions_builds`: `tier` vira `tier_letter`.
- [x] O PWA só atualiza quando a pessoa aceita, então versões antigas do site continuam lendo os nomes antigos. Na mesma migration, crie colunas geradas com o nome antigo (ex.: `usage_pct generated always as (usage_percent) stored`). Deixe pronta a migration que as apaga e me lembre de aplicá-la em duas semanas.
- [x] Atualize os scrapers, `champions_builds.py`, `championsMeta.js`, `utils/champions.js`, `championsBuilds.js`, `ChampionsRankLine`, `ChampionsSpeedTable` e `UsageBuilds`. Suba a chave do cache do `championsMeta.js` de v2 para v3.
- [x] `smogon_stats.tier` fica como está: é o termo da Smogon, e muita coisa lê.

- [x] Aceite: o advisor do Supabase não acusa mais tabela sem chave primária. As 4 abas do Champions e a ficha abrem sem erro, e o champions-sync roda verde.

## Fase 5. Workflows e configuração

### 5A. Node 24 em todo lugar

- [x] `.nvmrc` na raiz, `node-version-file: .nvmrc` nos 4 workflows que usam Node, `NODE_VERSION` no `netlify.toml`, `FROM` do `frontend/Dockerfile` e pré-requisitos do README.

### 5B. Cron fora do minuto 0

- [x] backup `'17 6 * * 1'`
- [x] smogon-sync `'23 6 2 * *'`
- [x] champions-monthly `'41 8 2 * *'`
- [x] champions-sync `'17 9 * * 2'`
- [x] supabase-keepalive `'37 9 * * *'`
- [x] trainer-data-check `'43 12 * * 1'`
- [x] keep-active `'13 5 1 * *'`

### 5C. Dependabot

- [x] O grupo geral leva só minor e patch. Versões major vão em PRs à parte: `eslint`, `@eslint/*` e `eslint-plugin-*` juntos; `react`, `react-dom` e `@types/react*` juntos.
- [x] Em `github-actions`, use `directories` com `"/"` e `"/.github/actions/*"`.

### 5D. Nomes das chaves do Supabase

- [x] Hoje `SUPABASE_KEY` é a chave secreta no `backup.yml` e nos workflows do Champions, e a pública no `supabase-keepalive.yml`. As chaves em uso já são `sb_secret_` e `sb_publishable_`, então os nomes passam a ser `SUPABASE_SECRET_KEY`, `SUPABASE_PUBLISHABLE_KEY` e `VITE_SUPABASE_PUBLISHABLE_KEY`.
- [x] Primeiro o código aceita o nome novo e cai no antigo: `config.py`, `supabase.js`, scripts e workflows (`${{ secrets.SUPABASE_SECRET_KEY || secrets.SUPABASE_KEY }}`).
- [ ] PARE. Me dê a lista do que criar no GitHub, no Render e no Netlify, só com os nomes.
- [ ] Depois que eu confirmar, tire os nomes antigos do código em outro commit e me diga quais secrets apagar. `SUPABASE_JWT_SECRET` sai do GitHub e continua no Render.
- [x] Complete o `backend/.env.example` com `LIMITLESS_API_KEY`.

- [x] Aceite: CI verde e uma execução manual verde de cada workflow alterado. (O champions-monthly não foi disparado: ele roda no dia 2.)

## Fase 6. Código do frontend

### 6A. Tiers

- [x] A lista dos 8 tiers fica em `src/data/tiers.js`, sem imports, para não aumentar o pacote inicial. `utils/tiers.js`, `PokemonDrawer` (`SMOGON_TIERS`) e `smogonMeta.js` (`BADGE_TIERS`) derivam dela. Apague `TIERS` de `services/api.js`, que ninguém usa.

### 6B. Nomes

- [x] `championsMeta.js` e `championsTeam.js` usam `toShowdownId` (`utils/showdownNames.js`). `ChampionsCompetitive`, `ChampionsSpeedTable` e `useChampionsPokemon` usam `toPokeApiSlug`.

### 6C. Scripts

- [x] `scripts/lib/csv.mjs` com `CSV_BASE` e um `readCsv` que aceita campo entre aspas, usado pelos 14 scripts que têm cópia e pelo `build-move-descriptions.mjs`. Para conferir, rode a versão antiga e a nova de cada script em seguida e compare as saídas byte a byte.

### 6D. TanStack Query

- Padrão: o de `hooks/useSmogonMeta.js`. Dado buscado não vai para useState.
- [x] Um memoize só, em `services/memoize.js`, no lugar das cópias de `smogonMeta.js`, `championsMeta.js` e `trainers.js`. Ele continua necessário porque `utils/` chama os serviços fora do React.
- [x] Dados da conta: queryKey com o userId, invalidateQueries depois de salvar ou apagar e removeQueries no logout.
- Um commit por lote:
  1. [x] Champions: `useChampionsFormats`, `useChampionsRoster`, `useChampionsPokemon`, `ChampionsRankLine`, `ChampionsSpeedTable`, `SpeedTab`, `ChampionsSection`.
  2. [x] Conta: `useSavedTeams`, `useSavedBuilds`, `useProfilePokemon`, `TeamManagerModal`, `SavedTeamsPanel`, `MyBuilds`.
  3. [x] Ficha: `PokemonDrawer`, `PokemonBuilds`, `PokemonEncounters`, `EvolutionTree`, `SpeedTierTable`, `MoveLearners`, `EggParents`, `MoveTable`, `MoveEffectRow`, `useGenderless`.
  4. [x] Resto: `GlobalSearch`, `LocationFilter`, `PreferencesPanel`, `ItemGrid`, `ItemsSection`, `Colophon`, `ProfilePanel`, `TrainerModal`, `TrainersSection`, `TrainerTeamPicker`, `usePokedexFilters`, `usePokedexView`, `useRegionalDex`, `FavoritesBoardSection`, `RouletteSection`.
- Ficam como estão, porque sincronizam ou guardam estado global: `App`, `useAccountBoard`, `useUserCollections`, `useSketchData`, `useEffectTranslation`, `useHeightMode`.

- [x] Aceite: nenhuma tela dos lotes busca dado com useEffect. Sem internet, a ficha já visitada continua abrindo.

## Fase 7. Visual

- [x] Antes de começar, tire prints de Pokédex, ficha (4 abas), Champions (4 abas), Times e Calculadora em 1280 e 390 px, no tema Smeargle e no Darkrai. Compare no fim de cada item.

### 7A. Cores (nenhum pixel pode mudar)

- [x] Codemod em `src/**/*.{js,jsx,css}`, só em utilitários do Tailwind (`bg-`, `text-`, `border-`, `ring-`, `fill-`..., com ou sem `/60`), sem tocar em nomes como `.paper-field`:

  | Nome antigo | Nome novo |
  |---|---|
  | `page` | `bg` |
  | `paper` | `surface` |
  | `paper-2` | `surface-2` |
  | `umber`, `brown`, `smeargle-textDim` | `muted` |
  | `sepia` | `ink-soft` |
  | `smeargle-text` | `ink` |
  | `olive`, `smeargle-olive` | `accent` |
  | `olive-deep` | `accent-fill` |
  | `olive-ink`, `vermilion`, `smeargle-ink-darkGreen` | `accent-text` |
  | `vermilion-deep` | `danger` |
  | `ochre`, `paint-ochre` | `secondary-icon` |
  | `ochre-deep` | `secondary-text` |

- [x] Cada par aponta para a mesma variável CSS. São 793 trocas em 114 arquivos, e o CSS compilado tem que ficar com as mesmas regras. Só a ordem delas pode mudar: confira elementos com duas cores de texto ou de fundo.
- [x] Depois, apague do `tailwind.config.js` os nomes antigos, o grupo `smeargle` e o grupo `pokemon`.

### 7B. Campos

- [x] O padrão é `.paper-field` e `.paper-label` (`index.css`). Crie as variações compactas `.paper-field-sm` (h-9, text-sm, largura automática) e `.paper-label-sm` (text-xs).
- [x] Troque `FIELD` em `PokemonDrawer`, `PokemonBuilds`, `SpeedTierTable` e `championsUi`, `FORMAT_FIELD` em `TeamBuilderSection` e `LABEL` nos 11 arquivos que o definem. Os campos do header continuam com o estilo deles.
- [x] Mantenha a regra que evita o zoom do iPhone nos campos (`index.css`).

### 7C. Números

- [x] `font-mono` vira `font-reading tabular-nums`, como o `NUM` do `championsUi.jsx` (114 usos em 59 arquivos). Os algarismos da Newsreader têm largura fixa, então as colunas continuam alinhadas.
- [x] Exceção: a caixa de colar time do Showdown (`ImportTeamForm`) usa a monoespaçada do sistema.
- [x] Remova `@fontsource-variable/jetbrains-mono` do `package.json`, do `fonts.css` e do `themes-personality.css`. No Tailwind, `mono` vira `ui-monospace, monospace`.

- [x] Aceite: 7A sem diferença nos prints; 7B e 7C só com as mudanças pedidas. `npm run audit:contrast` passa.

## Fase 8. Documentação

- [ ] Apague `frontend/README.md`.
- [ ] README da raiz: o cache da PokéAPI é de 14 dias, não de 24 horas. Atualize arquitetura, API, workflows, variáveis, backup e estrutura de pastas.
- [ ] Crie `docs/convencoes.md`, com uma linha por regra: nomes das chaves, nomes de colunas, leitura pública direto no Supabase, como criar um scraper, como criar uma migration, cron fora do minuto 0, cores, campos, números, TanStack Query e "a Smogon" no feminino (3 textos do Champions dizem "o Smogon": corrija).
- [ ] Cite esse arquivo no `AGENTS.md` ou no `CLAUDE.md`, para as próximas sessões seguirem as regras.
- [ ] Apague `docs/padronizacao.md`.

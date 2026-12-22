# Smearglepedia

Pokédex com dados de uso da Smogon, ficha de cada Pokémon, montagem de times, calculadora de dano e o meta do Pokémon Champions. Um projeto de fã para fãs, gratuito e sem anúncios.

Produção: [smearglepediaa.netlify.app](https://smearglepediaa.netlify.app). API: [pokemon-team-analytics.onrender.com](https://pokemon-team-analytics.onrender.com/docs).

![Tela inicial da Smearglepedia](img.png)

## Arquitetura

| Camada | Tecnologia | Hospedagem |
|---|---|---|
| Frontend | SPA em React 18 + Vite + Tailwind, com TanStack Query | Netlify |
| Backend | FastAPI (Python 3.13), só com a recomendação de times | Render |
| Importação dos dados e backup | scrapers em Python e scripts em Node | GitHub Actions |
| Banco de dados e autenticação | Supabase (Postgres + Auth) | Supabase |
| Dados de Pokémon | PokéAPI, consultada pelo navegador, e índices estáticos gerados a partir dela | — |
| Dados competitivos | Estatísticas mensais da Smogon na tabela `smogon_stats` | — |
| Dados do Pokémon Champions | Uso da Smogon/Showdown, tier list e win rate do Pikalytics e times de torneio do Limitless, nas tabelas `champions_*` | — |
| Cálculo de dano | @smogon/calc (MIT), no navegador | — |
| App instalável | vite-plugin-pwa (Workbox): instala no celular e abre sem internet | — |

O navegador lê da PokéAPI os detalhes de espécies, golpes e habilidades e guarda as respostas por 14 dias no IndexedDB. A lista da Pokédex, os tipos e os grupos de ovos vêm de um índice estático (`frontend/src/data/pokedex-index.json`), e os dados maiores (builds, quem aprende cada golpe, efeitos de itens) ficam em `frontend/public/data/`, baixados por arquivo quando a tela precisa.

As estatísticas da Smogon, os dados do Champions e os treinadores são públicos, e o navegador os lê direto do Supabase. As estatísticas e o Champions ficam guardados por 1 dia. As telas pedem os dados pelo TanStack Query (`services/queryClient.js`): a mesma consulta em duas telas sai uma vez só, a que falha é tentada de novo e, sem internet, o que já foi visitado abre do que está guardado.

O login, as preferências e os times salvos também usam o Supabase direto, com a chave pública e o RLS de cada tabela. O cliente é montado só com `@supabase/auth-js` e `@supabase/postgrest-js` (`services/supabase.js`), e o `auth-js` só é baixado quando há sessão salva ou alguém vai entrar. O backend valida o JWT do Supabase na rota da recomendação (só sessões de usuário, com `aud`/`role` = `authenticated`; HS256 ou as chaves novas pelo JWKS). A chave secreta fica só no Render e no GitHub Actions.

## O que o site faz

### Pokédex

As 1025 espécies e 133 formas regionais e alternativas, em grade ou lista, com filtros por geração, tipo (até dois), habilidade, golpe, grupo de ovos, Gigantamax e outros, além de ordenação por atributo. O filtro Megas e Primais mostra a pedra, a habilidade, os tipos e a diferença de cada atributo para a forma base. A busca aceita nome ou número e tolera erros de digitação. A grade é virtualizada: só as linhas perto da tela ficam montadas.

Também há as Pokédex regionais de cada jogo, favoritos e histórico (no navegador para quem não entrou, na conta para quem entrou) e a comparação de até 4 Pokémon lado a lado.

### Ficha do Pokémon

A ficha tem quatro abas:

- Resumo: atributos base, habilidades, criação, altura e peso, dados da espécie, fraquezas e resistências, evolução e onde encontrar.
- Golpes: golpes por geração e por forma de aprender. Na lista de ovo, o botão Pais mostra quem pode passar cada golpe; as evoluções herdam os golpes de ovo das pré-evoluções.
- Builds: as builds da Smogon, com cópia no formato do Showdown. No modo Champions, as 3 builds mais usadas nos times de torneio do Limitless, com os pontos de atributo da Smogon.
- Competitivo: uso na Smogon por tier (spreads, habilidades, itens e golpes mais usados) e a tabela de velocidade do tier. No modo Champions, o tier e o rank do Pikalytics, o uso no formato e a velocidade no meta dele.

A escala de altura põe o Pokémon ao lado de uma pessoa (Red ou Leaf, ou a altura cadastrada no perfil). Ela tem dois modos: Accurate, o padrão, com as medidas do [PokéSprites](https://pokesprites.com) (`public/data/accurate-heights.json`), e Pokédex, com a altura oficial.

A ficha também troca de forma, mostra a versão shiny e a fêmea, toca o cry e abre os sprites de cada jogo.

### Referência

O header mostra Pokédex, Golpes, Habilidades e Itens; Times, Calculadora, Liga, Tipos, Roleta e Quadro de favoritos ficam no menu "Referência" (no celular, a barra de baixo tem as quatro primeiras e o resto fica em "Mais").

- Golpes: todos os golpes, com Dynamax/G-Max, golpes Z e Concursos, e quem aprende cada um.
- Habilidades: efeito de cada uma e quem pode ter.
- Itens: itens em grade ou lista com o efeito, TMs por jogo com quem aprende e Berries.
- Tipos (`#/tipos`): a matriz 18×18 da geração atual (linhas = atacante, colunas = defensor), o resumo de cada tipo com atalho para a Pokédex filtrada e uma calculadora de defesa para tipo duplo, com os tipos no endereço (`?t1=fire&t2=flying`).
- Roleta (`#/roleta`): sorteia um Pokémon ou um tipo. Os Pokémon podem vir de uma dex regional, de uma rota ou de uma lista escolhida à mão, com a opção de não repetir o último sorteado.
- Quadro de favoritos (`#/quadro`): um Pokémon favorito por tipo em cada geração, mais inicial, forma alternativa (só regional, Mega, Primal ou Gigantamax), lendário e o favorito da geração, escolhido entre os da linha. A última linha guarda o favorito de cada coluna, escolhido entre os da coluna, e o canto escolhe entre os dessa linha e os da coluna Geração. Embaixo ficam o time e categorias como ave, mamífero e inseto regional, pseudo-lendário (só o último estágio), lendário de capa, Ultracriatura, Paradoxo, Pikachu cosplay (com os de boné), Shiny favorito, Vivillon e Alcremie favoritos (entre as estampas e variações), tipo e Poké Bola. Qualquer espaço pode virar shiny pelo botão Shiny da janela de escolha. Cada espaço aceita só quem se encaixa: entram as espécies e as formas da Pokédex, sem as variantes que não são outro Pokémon (Eevee parceiro, Gimmighoul andarilho, tamanhos de Pumpkaboo). As formas contam na geração em que surgiram (Raichu de Alola e Zygarde Completo na VII). Megas e Gigantamax valem na geração do Pokémon base e na da estreia. Um quadro salvo antes das regras perde o que não cabe mais. No rodapé da aba fica o quadro do dev, feito nela.

A tabela de tipos fica em `frontend/src/data/typeChart.js` e é a mesma usada pela ficha, pelo Team Builder e pela calculadora.

Os efeitos e descrições de golpes, habilidades e itens vêm da PokéAPI em inglês. A versão em pt-BR é uma tradução feita por IA, marcada como tal, e fica em `frontend/public/data/translations/`; cada texto tem um botão para trocar o idioma, e o padrão fica nas Preferências. Os nomes continuam em inglês.

### Pokémon Champions

A página `#/champions` (no menu Referência) mostra o meta de cada formato do Pokémon Champions: VGC, em duplas, e Battle Stadium Singles, cada um na sua regulation. Sem parâmetro, ela abre na regulation atual mais recente que tem dados; a escolhida fica no endereço (`?formato=`), e as encerradas aparecem no fim da lista. Ela tem quatro abas:

- Uso: uma linha por build (forma, item, habilidade e os 4 golpes) com 30 times ou mais nos torneios dos últimos 28 dias, com o win rate, a diferença para a média da forma e a cobertura contra os 30 Pokémon mais presentes; ou uma linha por Pokémon, com o tier, o uso, o win rate, o brought e o lead, e as Megas embaixo da espécie.
- Times: os 200 melhores times de torneio dos últimos 28 dias, com filtro por arquétipo (Tailwind, Trick Room, Sol, Chuva, Areia, Neve e Perish Trap) e por Pokémon, e os pares e núcleos mais comuns. Cada time mostra os 6 sets e pode ser copiado para o Showdown, aberto no Team Builder, salvo no perfil ou visto no Limitless.
- Velocidade: a velocidade de cada Pokémon liberado no nível 50 (neutra, positiva, com Choice Scarf, com Tailwind e no Trick Room), com os 20 mais usados marcados e uma busca que rola até a linha.
- Tendências: quem mais subiu e mais caiu no tier list de uma semana para a outra.

Os dados vêm de três fontes: o uso das partidas do Showdown publicado pela Smogon (mensal), o tier list e o win rate do [Pikalytics](https://www.pikalytics.com) (semanal) e as listas de times de torneio do [Limitless](https://play.limitlesstcg.com) (semanal). O Limitless só tem torneios de duplas, então o Battle Stadium Singles fica sem times e sem builds de torneio. O Team Builder monta times com as regras do formato: nível 50, até 32 pontos por atributo e 66 no total.

### Liga

Líderes de ginásio, Elite 4, campeões, rivais, equipes vilãs e as facções de Hisui, de Kanto a Kitakami, lidos da tabela `PokemonTrainers`. Cada card junta as batalhas do treinador; a ficha dele mostra o time de cada batalha e abre o confronto na calculadora.

Dentro de cada região, os cards seguem a ordem do jogo: líderes, Elite 4, campeão, rivais e as equipes vilãs, com o chefe antes dos subordinados. O mapa de papéis fica em `frontend/src/utils/trainers.js`; um papel fora dele vai para o fim da lista.

### Times

Time de até 6 Pokémon, com set completo (item, habilidade, natureza, EVs, IVs, Tera e golpes), importação e exportação no formato do Showdown, link para compartilhar (`#/times?time=...`, o time inteiro no endereço, sem banco) e times salvos na conta. Os sets novos já vêm com o item, a habilidade e os golpes mais usados na Smogon. A análise tem cinco abas:

- Fraquezas: a tabela de fraquezas do time.
- Cobertura: a cobertura dos golpes.
- Sugestões: o melhor próximo Pokémon para a vaga seguinte, por cobertura de tipos, sinergia e o meta do tier. Com conta, um botão traz também as sugestões do modelo de afinidade do backend (`/api/recommend`), que compara os parceiros de cada Pokémon nos times reais.
- Comparar: 2 ou 3 candidatos para uma vaga, cada um com o set mais usado do tier, comparados pelo teste do meta, pelas ameaças que resolvem ou pioram, pelas brechas de tipo e pelas funções.
- Esboço: monta times inteiros para um plano (tier de singles, estilo como Balance, Chuva ou Trick Room, Pokémon proibidos e limite de tipos repetidos).

Cada esboço cobre as funções do estilo (Hazards, Hazard Control, Pivot…), vem com sets das builds da Smogon e recebe a nota do teste do meta. Nesse teste, cada membro enfrenta as 20 ameaças mais usadas do tier, com Stealth Rock na entrada, prioridade, a versão com setup e a com Tera. A nota sobe quando há mais de uma resposta para cada ameaça e cai quando um membro carrega o time sozinho ou é 4× fraco a Rock sem Heavy-Duty Boots.

O esboço pode ser editado (fixar membros, trocar um vendo o efeito nas notas, corrigir a pior ameaça, regenerar o resto e desfazer), fica guardado no navegador e pode ser salvo em Meus times sem trocar o time em montagem.

### Calculadora de dano

Cálculo de dano: @smogon/calc (MIT), a mesma conta do calc.pokemonshowdown.com, rodando no navegador. A biblioteca vem em um pacote à parte, baixado só quando a calculadora ou o Esboço abrem. Batalhas simples ou duplas (golpes em dois alvos perdem 25%, com Helping Hand, Friend Guard, Battery, Power Spot, Flower Gift e as habilidades Ruin de um aliado), com as mecânicas de Scarlet e Violet ou as do Pokémon Champions, que liga sozinho quando um set do Champions entra. Também tem simulação de turnos, trocas, clima, terreno, salas, hazards, telas, Tera, golpes Z e Dynamax. Os lados podem vir de um time salvo ou do time de uma batalha da Liga.

O adaptador fica em `frontend/src/utils/calcEngine.js`. Os hazards, o saldo de cada fim de turno e as chances de nocaute continuam próprios (`residual.js`, `knockout.js`, `speed.js`, `battleRules.js`). A comparação com o motor antigo e as correções da biblioteca estão em `docs/calc-parity.md`.

### Conta e temas

Sem conta, favoritos e histórico ficam no navegador e sobem para a conta no primeiro login. Com conta, o site também guarda times, builds, o perfil (ícone, sexo e altura usados na escala) e as preferências: formato e nível padrão, estilo dos sprites da grade e da ficha, jogo da aba Golpes, página inicial, formas alternativas na Pokédex, animações reduzidas, economia de dados e tamanho do texto. O idioma dos nomes dos tipos, o dos textos da PokéAPI e o modo da escala de altura ficam só no navegador. A conta pode ser excluída em Meus dados.

O modo Pokédex põe nos cards um botão para registrar o Pokémon na sua dex, e a aba Minha dex mostra o progresso por geração.

São 20 temas, cada um com a sua logo: 10 de cor e 10 especiais, com decoração (Verão, Dia dos Namorados, Pokémon Day, 1º de abril, Páscoa, Festa Junina, Primavera, Aniversário, Halloween e Natal). O Pokémon Day usa 4 tons de Game Boy, fontes próprias e só pixel art. Quem não entrou vê o tema especial da data (o de Natal em dezembro, por exemplo) e o do Smeargle fora delas; o calendário fica em `frontend/src/theme/`. No aniversário do dev (9 de outubro) e nos Dias dos Namorados, quem usa outro tema recebe um convite para trocar só naquele dia.

### Busca do site

Ctrl+K (ou o "Buscar" do header; no celular, em "Mais") procura Pokémon, golpes, habilidades, itens, treinadores e seções. O Pokémon abre a ficha, o treinador abre na Liga, e golpe, habilidade e item abrem a seção deles já filtrada (`#/golpes?busca=thunderbolt`).

### Endereços

A ficha de um Pokémon e a de um treinador têm endereço próprio:

- `#/pokedex?pokemon=garchomp` abre a ficha do Garchomp; o parâmetro funciona em qualquer aba.
- `#/treinadores/giovanni` abre o Giovanni na Liga.

Aberta por clique, a ficha entra no histórico do navegador e o botão voltar a fecha. Trocar de Pokémon dentro dela (evolução, forma) não cria entradas novas. Um endereço que não existe mostra a página 404 com busca.

`frontend/public/og.png` (1200×630) e as tags Open Graph do `index.html` dão imagem e descrição ao link no WhatsApp, Discord e redes sociais.

## Rodando localmente

Pré-requisitos: Docker (ou Python 3.13, a versão de `backend/.python-version`), Node 24 (a versão de `.nvmrc`) e um projeto Supabase.

```bash
# Backend em http://localhost:8000 (documentação em /docs)
cp backend/.env.example backend/.env    # preencha as chaves do Supabase
docker compose up --build

# Frontend em http://localhost:5173, em outro terminal
cd frontend
cp .env.example .env
npm install
npm run dev
```

O `docker-compose.yml` sobe só o backend. Em desenvolvimento, `VITE_API_URL` fica vazio e o Vite redireciona `/api` para `http://localhost:8000`.

Sem Docker, o backend roda a partir de `backend/` com `pip install -r requirements.txt` e `uvicorn app.main:app --reload --port 8000`.

## Variáveis de ambiente

Backend (`backend/.env`, ou Environment no Render):

| Variável | Obrigatória | Notas |
|---|---|---|
| `SUPABASE_URL` | sim | |
| `SUPABASE_SECRET_KEY` | sim | chave secreta (`sb_secret_`), só no servidor |
| `SUPABASE_JWT_SECRET` | só para a API | valida os tokens enviados pelo frontend; os scrapers rodam sem ela |
| `ALLOWED_ORIGINS` | não | origens CORS separadas por vírgula; por padrão `http://localhost:5173` |
| `DEFAULT_TIER` | não | por padrão `gen9ou` |
| `LIMITLESS_API_KEY` | não | chave da API do Limitless, usada pela importação dos times de torneio; sem ela, a importação respeita o limite de 50 requisições a cada 5 minutos |

Frontend (`frontend/.env`, ou Environment variables no Netlify):

| Variável | Notas |
|---|---|
| `VITE_API_URL` | URL do serviço no Render; vazio em desenvolvimento |
| `VITE_SUPABASE_URL` | |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | chave pública (`sb_publishable_`), nunca a secreta |

As `VITE_*` entram no bundle durante o build: depois de alterá-las no Netlify, é preciso um novo deploy.

GitHub Actions (Settings > Secrets and variables > Actions):

| Secret | Obrigatório | Usado em |
|---|---|---|
| `SUPABASE_URL` | sim | todos os workflows que leem ou gravam no banco |
| `SUPABASE_SECRET_KEY` | sim | sincronizações e backup |
| `SUPABASE_PUBLISHABLE_KEY` | sim | teste de dados da Liga (no CI e no `trainer-data-check.yml`) e `supabase-keepalive.yml` |
| `LIMITLESS_API_KEY` | não | `champions-sync.yml` |
| `RENDER_DEPLOY_HOOK_URL` | não | deploy do backend pelo CI |

Os nomes antigos das chaves ainda valem enquanto as variáveis não forem trocadas: `SUPABASE_SERVICE_ROLE_KEY` no Render, `VITE_SUPABASE_ANON_KEY` no Netlify, `SUPABASE_KEY` (secreta) e `SUPABASE_ANON_KEY` (pública) no GitHub.

## Deploy

Frontend (Netlify): o `netlify.toml` na raiz define `base = "frontend"`, o build, a pasta `dist`, os headers de cache e segurança e o fallback de SPA. Conecte o repositório e defina as três `VITE_*`.

Backend (Render): Web Service com Root Directory `backend`.

- Build: `pip install -r requirements.txt`
- Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Health check: `/health`

`ALLOWED_ORIGINS` precisa incluir `https://smearglepediaa.netlify.app`, sem barra no final.

No plano gratuito, o Render suspende o serviço após 15 minutos sem tráfego e a primeira requisição seguinte demora. Por isso o navegador lê os dados públicos direto do Supabase, liberados pela política `*_public_read` de cada tabela, e o backend fica só com a recomendação. O Supabase gratuito também pausa projetos inativos; veja as tarefas agendadas abaixo.

### CI

`ci.yml` roda em push na `main` e na `futuras-atualizacoes` e em todo pull request:

- frontend: `npm run lint`, `npm test` e `npm run build`;
- backend: `ruff check .`, `pytest` (Supabase falso em memória, sem rede) e `pip-audit` nas dependências.

O `npm test` inclui `trainers-data.test.js`, que lê a tabela `PokemonTrainers` e falha se aparecer uma região, papel, etapa, mecânica ou jogo que o frontend não conhece. Ele usa a chave pública, como o site, pelos secrets `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` (a mesma `VITE_SUPABASE_PUBLISHABLE_KEY` do Netlify). Sem os secrets, como em pull requests de forks, o teste é pulado. Para rodar localmente:

```bash
cd frontend
SUPABASE_URL=... SUPABASE_PUBLISHABLE_KEY=... npx vitest run src/utils/trainers-data.test.js
```

A `SUPABASE_SECRET_KEY` é a chave secreta, usada pelo backup, que só lê, e pelas sincronizações, que gravam na `smogon_stats` e nas tabelas `champions_*`.

Com tudo verde em um push na `main`, o job `deploy-backend` chama o deploy hook do Render. Para usar, desligue o auto-deploy do serviço no Render e salve a URL do hook no secret `RENDER_DEPLOY_HOOK_URL`; sem o secret, o job não faz nada.

```bash
cd backend
pip install -r requirements.txt -r requirements-dev.txt
ruff check . && pytest
```

### Tarefas agendadas (GitHub Actions)

| Workflow | Quando (UTC) | O que faz | Secrets |
|---|---|---|---|
| `smogon-sync.yml` | dia 2, 06:23 | uso dos tiers da Geração 9 no mês anterior (ou no mês do input `month`) | `SUPABASE_URL`, `SUPABASE_SECRET_KEY` |
| `supabase-keepalive.yml` | todo dia, 09:37 | lê uma linha da `PokemonTrainers` com a chave pública, para o projeto gratuito não pausar | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` |
| `backup.yml` | segunda, 06:17 | cópia de `PokemonTrainers` e `smogon_stats` em `backups/` pela API REST, com commit só quando os dados mudam | `SUPABASE_URL`, `SUPABASE_SECRET_KEY` |
| `trainer-data-check.yml` | segunda, 12:43 | o mesmo teste de dados da `PokemonTrainers`, porque a tabela muda direto no Supabase, sem push | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` |
| `keep-active.yml` | dia 1, 05:13 | commit vazio na `main`, para o GitHub não desativar os agendamentos | nenhum |
| `champions-monthly.yml` | dia 2, 08:41 | uso do Champions na Smogon, roster legal pelo Showdown e win rate do Pikalytics do mês anterior | `SUPABASE_URL`, `SUPABASE_SECRET_KEY` |
| `champions-sync.yml` | terça, 09:17 | times de torneio do Limitless (com o top 200, os arquétipos e as builds) e o tier list semanal do Pikalytics, em dois jobs independentes | `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `LIMITLESS_API_KEY` (opcional) |

Todos os workflows também podem ser disparados na aba Actions. Nenhum roda no minuto 0, quando a fila do GitHub mais atrasa. As sincronizações rodam os scrapers no próprio runner e começam pela ação `.github/actions/scrapers`, que confere os secrets e instala o Python e as dependências.

O GitHub desativa workflows agendados após 60 dias sem atividade no repositório. O `keep-active.yml` evita isso com um commit vazio por mês, marcado com `[skip ci]` para não disparar deploy no Netlify.

### Backup e restauração

O `backup.yml` lê as tabelas pela API REST com a chave secreta (secrets `SUPABASE_URL` e `SUPABASE_SECRET_KEY`) e grava em `backups/`:

- `PokemonTrainers.json.gz` e `smogon_stats.json.gz`: todas as linhas e colunas, uma linha por registro, em ordem fixa;
- `PokemonTrainers.csv`: a mesma tabela em CSV, para conferir no navegador ou em uma planilha.

O backup leva os dados, não a estrutura: tabelas, índices, RLS e grants ficam em `supabase/migrations/` (veja [Migrations](#migrations)). A service_role só tem leitura na `PokemonTrainers`.

Para restaurar uma tabela (upsert pela chave primária; linhas que não estão no backup continuam lá):

```bash
# Na PokemonTrainers, a service_role precisa de escrita durante a restauração:
#   grant insert, update on public."PokemonTrainers" to service_role;   (e revoke depois)
SUPABASE_URL=https://<project-ref>.supabase.co SUPABASE_SECRET_KEY=<chave-secreta> \
  node scripts/restore-supabase.mjs PokemonTrainers backups/PokemonTrainers.json.gz
```

Versões anteriores ficam no histórico do git (`git log -- backups/`). As da `smogon_stats` de antes de 22/12/2026 têm colunas que saíram da tabela (`date`, `avg_weight` e `viability_ceiling`) e não restauram direto: tire essas colunas do arquivo antes.

Ficam de fora as tabelas `champions_*` e os dados das contas (este repositório é público).

## Migrations

`supabase/migrations/` recria o schema `public` do zero. A `20261222140132_base.sql` traz o banco inteiro como estava em 2026-12-22; depois dela, cada mudança é uma migration. As anteriores estão em `supabase/migrations_arquivo/`, só para consulta: o CLI não lê essa pasta. `supabase/pendentes/` guarda o SQL que espera uma data, dita no começo de cada arquivo.

O banco muda só por migration, com o [Supabase CLI](https://supabase.com/docs/guides/local-development) 3 e o Docker ligado:

```bash
npx supabase login && npx supabase link --project-ref <project-ref>   # uma vez por máquina
npx supabase migration new nome_da_mudanca   # cria o arquivo; o SQL vai nele
npx supabase db start                        # sobe só o banco local, com as migrations aplicadas
npx supabase db reset                        # recria o banco local e testa a sequência inteira
npx supabase db push --remote                # aplica no projeto hospedado
npx supabase db diff --remote                # sai vazio se o hospedado bate com as migrations
```

O histórico de migrations do projeto hospedado foi montado por SQL em 22/12/2026 e guarda só um comentário no lugar da base. No primeiro uso do CLI, rode `npx supabase migration repair 20261222140132 --status applied --remote`, que grava lá o conteúdo do arquivo; sem isso, um `migration fetch` troca o arquivo da base por esse comentário.

Tabela nova no `public` já nasce com RLS (event trigger `ensure_rls`), mas sem `select`, `insert`, `update` e `delete` para `anon`, `authenticated` e `service_role`: dê os grants na mesma migration.

## Dados da Smogon

`backend/app/scrapers/update_smogon.py` baixa os arquivos de uso e de moveset de `smogon.com/stats/<mês>/`, no corte de rating 1500, para os tiers da Geração 9 (OU, Ubers, UU, RU, NU, PU, LC, Doubles OU) e grava na tabela `smogon_stats`, com chave única `(name, tier, date_month)`. Cada tier troca as linhas do mês só depois de o arquivo novo ser validado: um tier que falha fica com os dados que tinha, os outros continuam e a execução termina com erro. `date_month` é o mês como `date` (dia 1).

```bash
cd backend
python -m app.scrapers.update_smogon            # mês anterior ao atual
python -m app.scrapers.update_smogon 2026-10    # mês específico
```

A API usa sempre o mês mais recente da tabela. A recomendação monta as matrizes de afinidade uma vez por tier e mês e as mantém em memória até chegar um mês novo.

As builds ficam em `frontend/src/data/gen9.json`. Depois de trocá-lo, rode `node scripts/build-smogon-sets.mjs` para gerar os arquivos que o site baixa; um teste confere se eles estão em dia.

A `name_key` (nome em minúsculas, coluna gerada) e o índice `(tier, name_key, date_month)` atendem a busca de um Pokémon por nome.

## Dados do Pokémon Champions

Os importadores ficam em `backend/app/scrapers/` e gravam com a chave secreta:

| Comando | Fonte | Tabelas |
|---|---|---|
| `python -m app.scrapers.update_champions [AAAA-MM]` | uso do Champions nas partidas do Showdown, publicado pela Smogon | `smogon_stats`, `champions_formats` |
| `python -m app.scrapers.showdown_roster` | Pokémon legais em cada formato, pelos dados do Showdown; uma regulation encerrada sai de lá e fica com o roster já gravado | `champions_roster` |
| `python -m app.scrapers.pikalytics [AAAA-MM]` | win rate mensal do Pikalytics | `champions_win_rates` |
| `python -m app.scrapers.pikalytics_weekly` | tier list semanal do Pikalytics (rank, letra, uso, win rate, brought e lead) | `champions_usage_snapshots` |
| `python -m app.scrapers.limitless [--dry-run saida.json]` | listas de times de torneio do Limitless | `champions_tournaments`, `champions_teams`, `champions_builds`, `champions_team_summary` |

O Limitless marca o formato do torneio com IDs próprios (M-A, M-B, M-C), ligados à regulation pela coluna `champions_formats.limitless_format_id`, que o importador preenche quando o Limitless passa a ter a regulation; as consultas usam sempre o ID da Smogon. Uma regulation que o Limitless ainda não tem fica com os torneios de VGC do Champions desde o começo dela. O importador fica com os torneios desde o começo da regulation (no máximo 28 dias atrás) que têm 16 jogadores ou mais, listas públicas e 90% dos times dentro do roster; um torneio que cita outra regulation no nome fica de fora. Uma regulation encerrada é importada uma vez, com os 28 dias antes do fim. Cada torneio é gravado assim que chega, e rodar de novo não duplica nada: um torneio importado até 2 dias depois de começar é baixado outra vez, porque podia estar em andamento. No fim, o importador recalcula o top 200 (taxa de vitória × log2(jogadores) × bônus de colocação), os arquétipos, os pares, os núcleos e as builds com 5 times ou mais. O Limitless não publica pontos de atributo: as builds levam os do spread mais usado na Smogon com a mesma natureza, do formato ou, enquanto ele não tem dados, da regulation anterior. Sem `LIMITLESS_API_KEY`, a primeira importação leva cerca de 30 minutos.

## API

| Método | Caminho | Auth | |
|---|---|---|---|
| GET | `/health` | não | |
| POST | `/api/recommend` | sim | recomendação para o time (Smogon ou Pokémon Champions) |

A recomendação espera `Authorization: Bearer <access token do Supabase>` e aceita 20 chamadas por minuto por conta. No corpo vão de 1 a 5 nomes no formato da Smogon (`team`) e as regras do time: o `tier`, ou `ruleset` igual a `champions` com o ID do formato em `format`. A resposta traz o melhor Pokémon para a vaga, as alternativas, a cobertura do time e os tipos que faltam; os campos estão em `/docs`.

## Convenções

As regras do código, do banco e dos workflows (nomes, migrations, scrapers, cores, campos, números e consultas) estão em [docs/convencoes.md](docs/convencoes.md).

## Estrutura

```
backend/
  app/
    main.py          rotas /health e /api/recommend
    core/            configuração, cliente do Supabase, validação do JWT e limite de chamadas por conta
    schemas/         modelos Pydantic da recomendação
    scrapers/        importação da Smogon, do Showdown, do Pikalytics e do Limitless; o common.py tem o cliente HTTP, a gravação em lotes e a linha de comando
    services/        recomendação, PokéAPI, consultas à smogon_stats e os cálculos dos times e builds do Champions
  tests/             pytest com Supabase falso em memória
frontend/
  src/
    sections/        uma tela por aba: Pokédex, Golpes, Habilidades, Itens, Tipos, Champions, Roleta, Quadro de favoritos, Liga, Times, Calculadora, 404
    components/      grade, ficha e janelas, com uma pasta por área: layout/ (header, abas, filtros), sheet/, moves/, items/, types/, champions/, team/, calc/, compare/, trainers/, account/, favorites/ (quadro e a imagem PNG) e ui/ (abas, janela e dica)
    copy/            textos editáveis dos estados vazios, do rodapé e das placas de geração
    navigation/      lista das abas e endereços por hash (#/pokedex, #/treinadores/giovanni, ?pokemon=…)
    i18n/            nomes dos tipos em português ou inglês
    data/            jogos e dexes regionais, tiers, tabela de tipos, índice da Pokédex, golpes, itens, builds (gen9.json)
    hooks/           consultas do TanStack Query (*Queries.js), filtros da Pokédex, sessão, dados de batalha, pontuação do Team Builder
    preferences/     preferências da conta
    theme/           temas de cor e o teste de contraste
    services/        PokéAPI (com cache no IndexedDB), Supabase, backend, sprites e o cliente do TanStack Query
    utils/           filtros, escala de altura, atributos (EVs/IVs/natureza), cálculo de dano, esboço
  public/data/       arquivos baixados sob demanda (builds por Pokémon e por tier, quem aprende cada golpe, efeitos de itens, traduções)
  scripts/
    build-accurate-heights.mjs alturas do PokéSprites (public/data/accurate-heights.json)
    build-default-avatar.mjs   avatar padrão do visitante em 112 px (public/avatar-default.webp)
    build-grid-sprites.mjs     miniaturas locais da arte oficial e do HOME para a grade
    build-logos.mjs            logos de cada tema em WebP
    build-move-descriptions.mjs descrição de cada golpe nos jogos (public/data/move-descriptions.json)
    build-pwa-icons.mjs        ícones do app instalável
    generate-blobs.mjs         formas das manchas atrás dos sprites (src/data/blobShapes.js, prévia em docs/blobs.png)
    sprite-dominant-colors.mjs cor de cada mancha a partir do sprite
    theme-fx-check.mjs         conferência dos temas especiais em um Chrome sem janela
    contrast-audit/            auditoria de contraste dos temas
scripts/
  lib/csv.mjs              leitura dos CSVs da PokéAPI, usada pelos scripts que geram dados a partir deles
  build-smogon-sets.mjs    divide gen9.json em frontend/public/data/smogon-sets/ (por Pokémon) e sketch-sets/ (por tier)
  build-pokedex-index.mjs  gera frontend/src/data/pokedex-index.json (variedades, espécies, tipos, grupos de ovos)
  build-machines.mjs       gera frontend/src/data/machines.json e frontend/public/data/machine-learners/ (quem aprende cada TM, por jogo)
  build-move-learners.mjs  gera frontend/public/data/move-learners/ (como cada Pokémon aprende cada golpe) dos CSVs da PokéAPI
  build-battle-data.mjs    gera frontend/src/data/battle-data.json (atributos base e golpes, para o esboço)
  build-abilities.mjs      gera frontend/src/data/abilities.json (habilidades, efeito curto e quem tem cada uma)
  build-items.mjs          gera frontend/src/data/items.json (itens com categoria e bolso)
  build-item-effects.mjs   gera frontend/public/data/item-effects.json (efeito de cada item)
  build-egg-parents.mjs    gera frontend/public/data/egg-parents/ (quem passa cada golpe de ovo)
  build-game-locations.mjs, build-megas.mjs, build-moves.mjs, build-move-names.mjs, build-contest-moves.mjs,
  build-base-stats.mjs, build-item-data.mjs   os demais dados estáticos (src/data/ e public/data/)
  backup-supabase.mjs      cópia das tabelas em backups/ (usado pelo backup.yml); restore-supabase.mjs restaura
  supabase-keepalive.mjs   leitura diária que mantém o projeto do Supabase ativo
backups/             cópias da PokemonTrainers e da smogon_stats, gravadas pelo backup.yml
docs/                convencoes.md (regras do projeto), calc-parity.md (comparação da calculadora com o motor antigo) e relatórios das manchas e do contraste
supabase/            migrations/ (schema do banco), pendentes/ (SQL que espera uma data), migrations_arquivo/ (histórico antigo) e config.jsonc (banco local)
.github/             workflows/ (CI, keep-alive do Supabase, sincronizações, backup e commit de atividade) e actions/scrapers/ (preparo dos scrapers)
AGENTS.md            instruções para agentes de código
netlify.toml         build e headers do frontend
docker-compose.yml   backend local
```

# Convenções do projeto

Uma regra por linha. Quando uma regra mudar, mude a linha no mesmo commit.

## Chaves e variáveis

- `SUPABASE_SECRET_KEY` é a chave secreta (`sb_secret_`): só no backend, nos scrapers e no backup.
- `SUPABASE_PUBLISHABLE_KEY` é a chave pública (`sb_publishable_`); no frontend ela se chama `VITE_SUPABASE_PUBLISHABLE_KEY`.
- `SUPABASE_JWT_SECRET` é só da API: os scrapers e os workflows rodam sem ela.
- Variável nova entra no `.env.example` e na tabela do README. O valor de uma chave não vai para código, log nem commit.

## Banco

- Percentual termina em `_percent` e vai de 0 a 100, win rate é `win_rate`, a letra do tier é `tier_letter` e o mês é `date_month` (um `date`, no dia 1).
- `smogon_stats.tier` fica com o termo da Smogon: `gen9ou` ou, no Champions, o ID do formato.
- Toda tabela tem chave primária.
- Dado público é lido pelo navegador direto no Supabase, com a política `<tabela>_public_read` e `grant select` para `anon` e `authenticated`. O backend fica só com o que precisa de servidor, porque o plano gratuito do Render dorme.
- O banco muda só por migration, nunca pelo painel: `npx supabase migration new <nome>`, o SQL no arquivo, `npx supabase db reset` para testar no banco local e `npx supabase db push --remote` para aplicar.
- Tabela nova nasce com RLS e sem permissões: os grants vão na mesma migration.
- A migration é aplicada antes do push do código que depende dela.
- Coluna renomeada deixa uma coluna gerada com o nome antigo, porque o site instalado só atualiza quando a pessoa aceita. O SQL que apaga a antiga espera duas semanas em `supabase/pendentes/`.

## Scrapers e workflows

- Scraper novo é um módulo em `backend/app/scrapers/` com `run_sync()` e, no `__main__`, `run_cli("Nome", run_sync)`. Ele roda com `python -m app.scrapers.<nome>`.
- Rede pelo `HttpClient` e gravação pelo `write_rows`, os dois de `scrapers/common.py`. O cliente do banco vem de `get_supabase()` (`core/supabase.py`), o único lugar com `create_client`.
- O que chega da fonte é validado antes de trocar as linhas antigas. Uma falha levanta `SyncError`, e a execução termina com erro.
- Um scraper não importa de outro, e `services/` não importa de `scrapers/`. O que dois scrapers usam fica no `common.py` ou em um módulo próprio, como o `smogon_stats.py`.
- O teste usa uma amostra da resposta da fonte, sem rede.
- No workflow, os secrets vão no `env` do job, e o passo seguinte ao checkout é a ação `.github/actions/scrapers`.
- Cron fora do minuto 0, quando a fila do GitHub mais atrasa, e em um horário que nenhum outro workflow usa.

## Visual

- Cor: classes do Tailwind com o nome do papel (`bg`, `surface`, `ink`, `muted`, `line`, `accent`, `secondary`, `danger`, `good`), nunca o do tom. Os valores ficam em `frontend/src/theme/themes.css`; cor nova entra lá e no `tailwind.config.js`.
- Mudou cor ou tema: `npm run audit:contrast`.
- Campo: `.paper-field` com o rótulo `.paper-label`. Em barra de filtros e na ficha, `.paper-field-sm` e `.paper-label-sm`. Um `select` leva também `cursor-pointer`. Os campos do header têm estilo próprio.
- A regra do `index.css` que põe 16px nos campos do iPhone fica: sem ela, o Safari dá zoom ao focar um campo.
- Número: `font-reading tabular-nums`, para as colunas alinharem. `font-mono` fica só nas caixas de colar texto do Showdown.

## Consultas (TanStack Query)

- Dado buscado não vai para `useState` nem é pedido em `useEffect`: `useQuery(opções, queryClient)`.
- Consulta usada em mais de uma tela é exportada em `frontend/src/hooks/*Queries.js`. A mesma `queryKey` divide a mesma resposta.
- O que é calculado da resposta vai em `select`, com função fora do componente, ou em `useMemo`, com os campos do resultado nas dependências e nunca o objeto inteiro do `useQuery`.
- Leitura do Supabase leva `retry: false`: o cliente dele já repete a que falha, por uns 7 segundos.
- Resposta que pode vir incompleta usa `staleTime: staleUnless(...)`, para a próxima tela pedir de novo.
- Dado da conta: chave `['account', userId, ...]` (`accountQueries.js`), `invalidateQueries` depois de salvar ou apagar e `removeQueries` ao sair.
- Fora do React, o serviço é chamado direto e guarda a resposta com o `memoize` de `services/memoize.js`.
- Dado guardado no navegador que muda de formato ganha outra versão na chave do cache, como o `v3` de `smogonMeta.js` e `championsMeta.js`.

## Texto

- A Smogon é feminina: "dados da Smogon", "a Smogon publica".

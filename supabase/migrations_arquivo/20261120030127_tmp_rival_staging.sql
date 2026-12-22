create table public._rival_staging (id bigserial primary key, trainer text, page text, idx int, head text, cap text, loc text, game text, tpl text, team text);
alter table public._rival_staging enable row level security;
create policy tmp_insert on public._rival_staging for insert to anon with check (true);
grant insert on public._rival_staging to anon; grant usage on sequence public._rival_staging_id_seq to anon;

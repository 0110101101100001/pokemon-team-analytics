create table public._rem_staging (id bigserial primary key, trainer text, head text, cap text, loc text, game text, gim text, team text);
alter table public._rem_staging enable row level security;
create policy tmp_insert on public._rem_staging for insert to anon with check (true);
grant insert on public._rem_staging to anon; grant usage on sequence public._rem_staging_id_seq to anon;

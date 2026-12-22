create table public._pwt_staging (id bigserial primary key, trainer text, variant text, role text, team text);
alter table public._pwt_staging enable row level security;
create policy tmp_insert on public._pwt_staging for insert to anon with check (true);
grant insert on public._pwt_staging to anon; grant usage on sequence public._pwt_staging_id_seq to anon;

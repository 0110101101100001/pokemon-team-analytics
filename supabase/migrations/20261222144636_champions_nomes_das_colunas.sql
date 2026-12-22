-- Um nome por conceito: percentual termina em _percent, win rate é win_rate e a letra do tier list é tier_letter.
alter table public.champions_usage_snapshots rename column usage_pct to usage_percent;
alter table public.champions_usage_snapshots rename column win_rate_pct to win_rate;
alter table public.champions_usage_snapshots rename column brought_pct to brought_percent;
alter table public.champions_usage_snapshots rename column lead_pct to lead_percent;
alter table public.champions_usage_snapshots
  rename constraint champions_usage_snapshots_usage_pct_check to champions_usage_snapshots_usage_percent_check;
alter table public.champions_usage_snapshots
  rename constraint champions_usage_snapshots_win_rate_pct_check to champions_usage_snapshots_win_rate_check;
alter table public.champions_usage_snapshots
  rename constraint champions_usage_snapshots_brought_pct_check to champions_usage_snapshots_brought_percent_check;
alter table public.champions_usage_snapshots
  rename constraint champions_usage_snapshots_lead_pct_check to champions_usage_snapshots_lead_percent_check;

alter table public.champions_builds rename column tier to tier_letter;
alter table public.champions_builds rename constraint champions_builds_tier_check to champions_builds_tier_letter_check;

-- O PWA só atualiza quando a pessoa aceita: as versões antigas do site ainda leem os nomes antigos, que ficam como
-- cópia até supabase/pendentes/champions_apaga_nomes_antigos.sql.
alter table public.champions_usage_snapshots
  add column usage_pct numeric(5,2) generated always as (usage_percent) stored,
  add column win_rate_pct numeric(5,2) generated always as (win_rate) stored,
  add column brought_pct numeric(5,2) generated always as (brought_percent) stored,
  add column lead_pct numeric(5,2) generated always as (lead_percent) stored;

alter table public.champions_builds
  add column tier text generated always as (tier_letter) stored;

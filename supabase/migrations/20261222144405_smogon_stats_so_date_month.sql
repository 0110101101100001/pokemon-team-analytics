-- O mês fica só em date_month. A coluna date era a cópia em texto dele, mantida pelo gatilho até o código inteiro
-- passar a ler date_month; avg_weight e viability_ceiling nunca foram lidas.
drop trigger smogon_stats_sync_month on public.smogon_stats;
drop function public.smogon_stats_sync_month();

drop index public.idx_smogon_query;
drop index public.idx_smogon_stats_tier_name_key;

alter table public.smogon_stats
  drop constraint unique_pokemon_format_month,
  drop column date,
  drop column avg_weight,
  drop column viability_ceiling;

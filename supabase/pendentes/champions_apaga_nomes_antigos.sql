-- Aplicar a partir de 2027-01-05, duas semanas depois da troca dos nomes: até lá o PWA já se atualizou para quase todo
-- mundo. Crie a migration com `supabase migration new champions_apaga_nomes_antigos`, copie o SQL e apague este arquivo.
alter table public.champions_usage_snapshots
  drop column usage_pct,
  drop column win_rate_pct,
  drop column brought_pct,
  drop column lead_pct;

alter table public.champions_builds
  drop column tier;

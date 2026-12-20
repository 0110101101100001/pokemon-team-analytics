-- Formato do Limitless de cada formato do Champions. As tabelas continuam usando o ID do Smogon (champions_formats.id)
-- como chave; esta coluna só diz qual formato de VGC do Limitless (GET /games) corresponde a ele. Null quando o
-- Limitless ainda não tem a regulation (os torneios dela vêm como CUSTOM ou com o formato da anterior) e nos formatos de
-- simples, que o Limitless não tem. O importador semanal preenche quando o Limitless passa a listar a regulation.
alter table public.champions_formats add column limitless_format_id text;

comment on column public.champions_formats.limitless_format_id is
  'Formato de VGC no Limitless (GET /games), como "M-C". Null sem formato lá. A chave das tabelas é o ID do Smogon.';

-- No Limitless (GET /games, jogo VGC) os formatos do Champions são as regulations M-A, M-B e M-C.
update public.champions_formats
  set limitless_format_id = regulation
  where mode = 'doubles' and regulation in ('M-A', 'M-B', 'M-C');

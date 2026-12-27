-- Halloween: o tema passa do Trevenant (trevenant-shiny) para o Mimikyu (mimikyu), e o CHECK troca um pelo outro.
-- Quem usava o Trevenant fica no Halloween novo. O CHECK sai antes do update: o antigo não aceita o id novo.
-- O Dia de Star Wars usa o id que já existia (serperior).
alter table public.user_settings drop constraint user_settings_theme_chk;
update public.user_settings set theme = 'mimikyu' where theme = 'trevenant-shiny';
alter table public.user_settings add constraint user_settings_theme_chk check (theme in ('smeargle','wailord','empoleon','groudon','zoroark','chandelure','serperior','pikachu','sylveon','haxorus','heracross','darkrai','aggron','ninetales-shiny','maushold','delibird','scorbunny','alcremie','mimikyu','nickit','mr-rime','eevee'));

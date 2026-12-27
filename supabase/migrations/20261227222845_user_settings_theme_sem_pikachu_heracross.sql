-- Pokémon Day (pikachu) e Aniversário (heracross) saíram do site: o CHECK deixa de aceitar os dois ids.
-- Quem usava um deles passa para o Smeargle, o tema padrão.
update public.user_settings set theme = 'smeargle' where theme in ('pikachu', 'heracross');
alter table public.user_settings drop constraint user_settings_theme_chk;
alter table public.user_settings add constraint user_settings_theme_chk check (theme in ('smeargle','wailord','empoleon','groudon','zoroark','chandelure','serperior','sylveon','haxorus','darkrai','aggron','ninetales-shiny','maushold','delibird','scorbunny','alcremie','mimikyu','nickit','mr-rime','eevee'));

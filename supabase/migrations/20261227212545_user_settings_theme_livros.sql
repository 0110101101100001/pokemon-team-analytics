-- Antes que o Café Esfrie (eevee), o tema de maio, entra no CHECK; o Staraptor (staraptor) saiu do site e sai dele também.
-- Quem estivesse no Staraptor volta ao padrão: sem isso, a linha antiga não passaria no CHECK novo.
update public.user_settings set theme = 'smeargle' where theme = 'staraptor';
alter table public.user_settings drop constraint user_settings_theme_chk;
alter table public.user_settings add constraint user_settings_theme_chk check (theme in ('smeargle','wailord','empoleon','groudon','zoroark','chandelure','serperior','pikachu','sylveon','haxorus','heracross','darkrai','aggron','ninetales-shiny','maushold','delibird','scorbunny','alcremie','trevenant-shiny','nickit','mr-rime','eevee'));

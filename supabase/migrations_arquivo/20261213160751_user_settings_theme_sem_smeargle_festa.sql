update public.user_settings set theme = 'smeargle' where theme = 'smeargle-festa';
alter table public.user_settings drop constraint user_settings_theme_chk;
alter table public.user_settings add constraint user_settings_theme_chk check (theme in ('smeargle','wailord','empoleon','groudon','zoroark','chandelure','serperior','pikachu','sylveon','haxorus','heracross','darkrai','aggron','ninetales-shiny','staraptor','maushold','delibird','scorbunny','alcremie','trevenant-shiny'));

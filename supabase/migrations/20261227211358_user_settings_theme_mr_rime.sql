-- Noites Brancas (mr-rime), o tema de novembro: o CHECK passa a aceitar o id novo, mantendo todos os atuais.
alter table public.user_settings drop constraint user_settings_theme_chk;
alter table public.user_settings add constraint user_settings_theme_chk check (theme in ('smeargle','wailord','empoleon','groudon','zoroark','chandelure','serperior','pikachu','sylveon','haxorus','heracross','darkrai','aggron','ninetales-shiny','staraptor','maushold','delibird','scorbunny','alcremie','trevenant-shiny','nickit','mr-rime'));

-- Noite Estrelada: o tema do Heracross volta ao site. A lista é a da migration anterior (já sem Aggron, Ninetales, Empoleon e
-- Sylveon), com o id de volta.
alter table public.user_settings drop constraint user_settings_theme_chk;
alter table public.user_settings add constraint user_settings_theme_chk check (theme in ('smeargle','wailord','groudon','zoroark','chandelure','serperior','haxorus','heracross','darkrai','maushold','delibird','scorbunny','alcremie','mimikyu','nickit','mr-rime','eevee'));

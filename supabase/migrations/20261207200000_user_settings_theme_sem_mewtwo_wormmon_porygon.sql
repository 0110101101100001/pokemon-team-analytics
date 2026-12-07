-- Mewtwo, Wormmon e Porygon saem: quem tinha um deles salvo volta ao padrão, e o CHECK aceita os 19 ids restantes.
update public.user_settings set theme = 'smeargle' where theme in ('mewtwo','wormmon','porygon');
alter table public.user_settings drop constraint user_settings_theme_chk;
alter table public.user_settings add constraint user_settings_theme_chk check (theme in ('smeargle','wailord','empoleon','groudon','zoroark','chandelure','serperior','pikachu','sylveon','haxorus','heracross','darkrai','aggron','ninetales-shiny','staraptor','maushold','delibird','scorbunny','ventos-ondas'));

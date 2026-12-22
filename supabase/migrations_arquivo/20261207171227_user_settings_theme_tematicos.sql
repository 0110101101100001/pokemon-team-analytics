-- Seis temas temáticos (delibird, mewtwo, wormmon, scorbunny, porygon, ventos-ondas): 22 ids aceitos.
alter table public.user_settings drop constraint user_settings_theme_chk;
alter table public.user_settings add constraint user_settings_theme_chk check (theme in ('smeargle','wailord','empoleon','groudon','zoroark','chandelure','serperior','pikachu','sylveon','haxorus','heracross','darkrai','aggron','ninetales-shiny','staraptor','maushold','delibird','mewtwo','wormmon','scorbunny','porygon','ventos-ondas'));

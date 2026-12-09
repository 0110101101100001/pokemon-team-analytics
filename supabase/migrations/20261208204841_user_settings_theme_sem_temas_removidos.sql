-- Mewtwo, Wormmon, Porygon e Ventos e Ondas saem (substitui a 20261207200000, que nunca foi aplicada e saiu do repo): quem tinha um
-- deles salvo volta ao Smeargle, e o CHECK aceita só os 20 ids de themes.js.
update public.user_settings set theme = 'smeargle' where theme in ('mewtwo','wormmon','porygon','ventos-ondas');
alter table public.user_settings drop constraint user_settings_theme_chk;
alter table public.user_settings add constraint user_settings_theme_chk check (theme in ('smeargle','wailord','empoleon','groudon','zoroark','chandelure','serperior','pikachu','sylveon','haxorus','heracross','darkrai','aggron','ninetales-shiny','staraptor','maushold','delibird','scorbunny','alcremie','trevenant-shiny'));

-- O modo esboço virou o modo Pokédex (Configurações da conta → Minha dex): em vez de pintar o Pokémon ao abrir a
-- ficha, a pessoa registra cada um pelo botão do card, para montar a própria dex ou living dex. Mesmos dados, nome novo.

alter table public.user_settings rename column sketch_mode to dex_mode;
alter table public.user_settings rename column painted_pokemon to dex_registered;
alter table public.user_settings rename constraint user_settings_painted_pokemon_size to user_settings_dex_registered_size;

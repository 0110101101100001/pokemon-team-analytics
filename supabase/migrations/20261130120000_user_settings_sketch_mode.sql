-- Modo esboço da Pokédex (Configurações da conta → Perfil): com ele ligado, o Pokémon que a conta ainda não abriu
-- aparece como esboço a lápis na grade e passa a "pintado" ao abrir a ficha. O histórico não serve para isso: guarda
-- só as 60 visitas mais recentes, e os mais antigos voltariam a ser esboço.

alter table public.user_settings
  add column sketch_mode boolean not null default false,
  -- Nomes da grade (os mesmos de user_favorites.pokemon_name) já abertos com o modo ligado.
  -- 2000 cobre todas as espécies e formas com folga; o tamanho barra uma lista de nomes gigantes pela API.
  add column painted_pokemon text[] not null default '{}'
    constraint user_settings_painted_pokemon_size check (
      cardinality(painted_pokemon) <= 2000 and pg_column_size(painted_pokemon) < 65536
    );

-- O ginásio de Viridian (Earth Badge) é o 8º de Kanto. As linhas do Giovanni guardavam 3, a ordem das batalhas
-- dele no jogo (Rocket Hideout 1, Silph Co. 2, ginásio 3), e a ficha mostrava "3º ginásio".
update public."PokemonTrainers"
set "Order" = 8
where "Card_ID" in (
  'gen1-kanto-gym-giovanni-red-blue',
  'gen1-kanto-gym-giovanni-yellow',
  'gen3-kanto-gym-giovanni-frlg',
  'gen7-kanto-gym-giovanni-lgpe'
)
and "Order" = 3;

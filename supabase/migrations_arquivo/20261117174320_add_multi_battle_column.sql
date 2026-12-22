alter table public."PokemonTrainers" add column "Multi_Battle" boolean not null default false;
update public."PokemonTrainers" set "Multi_Battle"=true, "Team_Variant"=null where "Team_Variant"='Multi Battle Partner';
update public."PokemonTrainers" set "Multi_Battle"=true where "Card_ID" like 'gen4-johto-rival-silver-multi-battle-%';

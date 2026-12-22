create index if not exists pokemon_trainers_lookup_idx on public."PokemonTrainers" ("Trainer_Slug", "Games_Label", "Battle_Stage", "Order");

alter table public."PokemonTrainers"
  add constraint trainers_battle_stage_chk check ("Battle_Stage" in ('Main Story','Post-Game','Rematch')),
  add constraint trainers_team_size_chk check ("Team_Size" between 1 and 6),
  add constraint trainers_levels_chk check ("Avg_Level" between 1 and 100 and "Ace_Level" between 1 and 100),
  add constraint trainers_order_chk check ("Order" >= 1),
  add constraint trainers_team_json_chk check (jsonb_typeof("Team_JSON") = 'array' and jsonb_array_length("Team_JSON") = "Team_Size");

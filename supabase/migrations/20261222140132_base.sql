-- Schema public inteiro, como estava no projeto hospedado em 2026-12-22: tabelas, view, funções, gatilhos, índices,
-- RLS, políticas e grants. Substitui as 52 migrations guardadas em supabase/migrations_arquivo/.
-- Feita com `supabase db dump`; o bloco abaixo e o event trigger do fim foram acrescentados à mão.

-- O banco local nasce dando todos os privilégios das tabelas novas às roles da API; o hospedado, não. Sem isto, as
-- tabelas criadas aqui ficariam com grants a mais.
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON TABLES FROM "anon", "authenticated", "service_role";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON SEQUENCES FROM "anon", "authenticated", "service_role";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON FUNCTIONS FROM "anon", "authenticated", "service_role";

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

COMMENT ON SCHEMA "public" IS 'standard public schema';

CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";

CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";

CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";

CREATE OR REPLACE FUNCTION "public"."delete_own_account"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Sem sessão' using errcode = '42501';
  end if;
  delete from auth.users where id = me;
end;
$$;

ALTER FUNCTION "public"."delete_own_account"() OWNER TO "postgres";

CREATE OR REPLACE FUNCTION "public"."enforce_teams_limit"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  if (select count(*) from public.teams where user_id = new.user_id) >= 100 then
    raise exception 'limite de 100 times atingido';
  end if;
  return new;
end $$;

ALTER FUNCTION "public"."enforce_teams_limit"() OWNER TO "postgres";

CREATE OR REPLACE FUNCTION "public"."enforce_user_builds_limit"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  if (select count(*) from public.user_builds where user_id = new.user_id) >= 200 then
    raise exception 'limite de 200 builds atingido';
  end if;
  return new;
end $$;

ALTER FUNCTION "public"."enforce_user_builds_limit"() OWNER TO "postgres";

CREATE OR REPLACE FUNCTION "public"."enforce_user_favorites_limit"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  if (select count(*) from public.user_favorites where user_id = new.user_id) >= 2000 then
    raise exception 'limite de 2000 favoritos atingido';
  end if;
  return new;
end $$;

ALTER FUNCTION "public"."enforce_user_favorites_limit"() OWNER TO "postgres";

CREATE OR REPLACE FUNCTION "public"."rls_auto_enable"() RETURNS "event_trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog'
    AS $$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname INTO tbl FROM pg_catalog.pg_class c WHERE c.oid = cmd.objid;
        EXECUTE format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$$;

ALTER FUNCTION "public"."rls_auto_enable"() OWNER TO "postgres";

CREATE OR REPLACE FUNCTION "public"."set_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  new.updated_at := now();
  return new;
end;
$$;

ALTER FUNCTION "public"."set_updated_at"() OWNER TO "postgres";

CREATE OR REPLACE FUNCTION "public"."smogon_stats_sync_month"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  if new.date_month is null and new.date is not null then
    new.date_month := to_date(new.date || '-01', 'YYYY-MM-DD');
  elsif new.date is null and new.date_month is not null then
    new.date := to_char(new.date_month, 'YYYY-MM');
  end if;
  return new;
end $$;

ALTER FUNCTION "public"."smogon_stats_sync_month"() OWNER TO "postgres";

CREATE OR REPLACE FUNCTION "public"."teams_keep_ruleset"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  if new.ruleset is distinct from old.ruleset or new.format_id is distinct from old.format_id then
    raise exception 'o ruleset e o formato de um time não mudam depois de criado';
  end if;
  return new;
end $$;

ALTER FUNCTION "public"."teams_keep_ruleset"() OWNER TO "postgres";

CREATE OR REPLACE FUNCTION "public"."trim_user_history"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  delete from public.user_history
  where user_id = new.user_id
    and id not in (
      select id from public.user_history
      where user_id = new.user_id
      order by viewed_at desc
      limit 60
    );
  return null;
end $$;

ALTER FUNCTION "public"."trim_user_history"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";

CREATE TABLE IF NOT EXISTS "public"."PokemonTrainers" (
    "Card_ID" "text" NOT NULL,
    "Generation" bigint,
    "Region" "text",
    "Location_Region" "text",
    "Games_Label" "text",
    "Games_JSON" "jsonb",
    "Battle_Stage" "text",
    "Role" "text",
    "Order" bigint,
    "Location" "text",
    "Badge_Name" "text",
    "Badge_Slug" "text",
    "Trainer_Name" "text",
    "Trainer_Slug" "text",
    "Team_Variant" "text",
    "Specialty_Type" "text",
    "Battle_Gimmick" "text",
    "Team_Size" bigint,
    "Ace_Pokemon" "text",
    "Ace_Pokemon_Slug" "text",
    "Ace_Level" bigint,
    "Avg_Level" double precision,
    "Team_Summary" "text",
    "Team_JSON" "jsonb",
    "Multi_Battle" boolean DEFAULT false NOT NULL,
    CONSTRAINT "trainers_battle_stage_chk" CHECK (("Battle_Stage" = ANY (ARRAY['Main Story'::"text", 'Post-Game'::"text", 'Rematch'::"text"]))),
    CONSTRAINT "trainers_levels_chk" CHECK (("Avg_Level" BETWEEN 1 AND 100) AND ("Ace_Level" BETWEEN 1 AND 100)),
    CONSTRAINT "trainers_order_chk" CHECK (("Order" >= 1)),
    CONSTRAINT "trainers_team_json_chk" CHECK ((("jsonb_typeof"("Team_JSON") = 'array'::"text") AND ("jsonb_array_length"("Team_JSON") = "Team_Size"))),
    CONSTRAINT "trainers_team_size_chk" CHECK ((("Team_Size" >= 1) AND ("Team_Size" <= 6)))
);

ALTER TABLE "public"."PokemonTrainers" OWNER TO "postgres";

CREATE TABLE IF NOT EXISTS "public"."champions_builds" (
    "format_id" "text" NOT NULL,
    "computed_at" timestamp with time zone NOT NULL,
    "species" "text" NOT NULL,
    "form" "text" NOT NULL,
    "types" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "mega" boolean DEFAULT false NOT NULL,
    "item" "text",
    "ability" "text",
    "moves" "text"[] NOT NULL,
    "teams" integer NOT NULL,
    "species_teams" integer NOT NULL,
    "share_of_species" numeric(5,2) NOT NULL,
    "wins" integer NOT NULL,
    "losses" integer NOT NULL,
    "win_rate" numeric(5,2),
    "win_delta" numeric(6,2),
    "nature" "text",
    "nature_share" numeric(5,2),
    "points" "jsonb",
    "points_format" "text",
    "points_month" "text",
    "partners" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "super_effective" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "resisted" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "targets" integer NOT NULL,
    "tier" "text",
    CONSTRAINT "champions_builds_tier_check" CHECK (("tier" = ANY (ARRAY['S'::"text", 'A'::"text", 'B'::"text", 'C'::"text", 'D'::"text"])))
);

ALTER TABLE "public"."champions_builds" OWNER TO "postgres";

CREATE TABLE IF NOT EXISTS "public"."champions_formats" (
    "id" "text" NOT NULL,
    "label" "text" NOT NULL,
    "regulation" "text" NOT NULL,
    "mode" "text" NOT NULL,
    "active" boolean DEFAULT false NOT NULL,
    "start_date" "date",
    "end_date" "date",
    "limitless_format_id" "text",
    CONSTRAINT "champions_formats_mode_check" CHECK (("mode" = ANY (ARRAY['singles'::"text", 'doubles'::"text"])))
);

ALTER TABLE "public"."champions_formats" OWNER TO "postgres";

COMMENT ON COLUMN "public"."champions_formats"."limitless_format_id" IS 'Formato de VGC no Limitless (GET /games), como "M-C". Null sem formato lá. A chave das tabelas é o ID do Smogon.';

CREATE TABLE IF NOT EXISTS "public"."champions_roster" (
    "format_id" "text" NOT NULL,
    "pokemon" "text" NOT NULL,
    "mega_capable" boolean DEFAULT false NOT NULL
);

ALTER TABLE "public"."champions_roster" OWNER TO "postgres";

CREATE TABLE IF NOT EXISTS "public"."champions_team_summary" (
    "format_id" "text" NOT NULL,
    "computed_at" timestamp with time zone NOT NULL,
    "payload" "jsonb" NOT NULL
);

ALTER TABLE "public"."champions_team_summary" OWNER TO "postgres";

CREATE TABLE IF NOT EXISTS "public"."champions_teams" (
    "tournament_id" "text" NOT NULL,
    "player_id" "text" NOT NULL,
    "format_id" "text" NOT NULL,
    "player_name" "text",
    "country" "text",
    "placing" integer,
    "wins" integer DEFAULT 0 NOT NULL,
    "losses" integer DEFAULT 0 NOT NULL,
    "ties" integer DEFAULT 0 NOT NULL,
    "pokemon" "jsonb" NOT NULL,
    "archetypes" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "score" numeric(8,4),
    "top_rank" integer,
    "source_url" "text" NOT NULL,
    CONSTRAINT "champions_teams_losses_check" CHECK (("losses" >= 0)),
    CONSTRAINT "champions_teams_placing_check" CHECK (("placing" > 0)),
    CONSTRAINT "champions_teams_ties_check" CHECK (("ties" >= 0)),
    CONSTRAINT "champions_teams_top_rank_check" CHECK (("top_rank" > 0)),
    CONSTRAINT "champions_teams_wins_check" CHECK (("wins" >= 0))
);

ALTER TABLE "public"."champions_teams" OWNER TO "postgres";

CREATE TABLE IF NOT EXISTS "public"."champions_tournaments" (
    "id" "text" NOT NULL,
    "format_id" "text" NOT NULL,
    "name" "text" NOT NULL,
    "date" timestamp with time zone NOT NULL,
    "players" integer NOT NULL,
    "mode" "text",
    "organizer" "text",
    "url" "text" NOT NULL,
    "imported_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "champions_tournaments_players_check" CHECK (("players" >= 0))
);

ALTER TABLE "public"."champions_tournaments" OWNER TO "postgres";

CREATE TABLE IF NOT EXISTS "public"."champions_usage_snapshots" (
    "format_id" "text" NOT NULL,
    "snapshot_date" "date" NOT NULL,
    "week_label" "text",
    "rank" integer NOT NULL,
    "pokemon" "text" NOT NULL,
    "tier_letter" "text" NOT NULL,
    "usage_pct" numeric(5,2) NOT NULL,
    "win_rate_pct" numeric(5,2),
    "brought_pct" numeric(5,2),
    "lead_pct" numeric(5,2),
    CONSTRAINT "champions_usage_snapshots_brought_pct_check" CHECK ((("brought_pct" >= (0)::numeric) AND ("brought_pct" <= (100)::numeric))),
    CONSTRAINT "champions_usage_snapshots_lead_pct_check" CHECK ((("lead_pct" >= (0)::numeric) AND ("lead_pct" <= (100)::numeric))),
    CONSTRAINT "champions_usage_snapshots_rank_check" CHECK (("rank" > 0)),
    CONSTRAINT "champions_usage_snapshots_tier_letter_check" CHECK (("tier_letter" = ANY (ARRAY['S'::"text", 'A'::"text", 'B'::"text", 'C'::"text", 'D'::"text"]))),
    CONSTRAINT "champions_usage_snapshots_usage_pct_check" CHECK ((("usage_pct" >= (0)::numeric) AND ("usage_pct" <= (100)::numeric))),
    CONSTRAINT "champions_usage_snapshots_win_rate_pct_check" CHECK ((("win_rate_pct" >= (0)::numeric) AND ("win_rate_pct" <= (100)::numeric)))
);

ALTER TABLE "public"."champions_usage_snapshots" OWNER TO "postgres";

CREATE TABLE IF NOT EXISTS "public"."champions_win_rates" (
    "format_id" "text" NOT NULL,
    "pokemon" "text" NOT NULL,
    "date_month" "date" NOT NULL,
    "win_rate" numeric(6,3) NOT NULL,
    "wins" integer,
    "losses" integer,
    CONSTRAINT "champions_win_rates_win_rate_check" CHECK ((("win_rate" >= (0)::numeric) AND ("win_rate" <= (100)::numeric)))
);

ALTER TABLE "public"."champions_win_rates" OWNER TO "postgres";

CREATE OR REPLACE VIEW "public"."pokemon_trainers" WITH ("security_invoker"='true') AS
 SELECT "Card_ID" AS "card_id",
    "Generation" AS "generation",
    "Region" AS "region",
    "Location_Region" AS "location_region",
    "Games_Label" AS "games_label",
    "Games_JSON" AS "games_json",
    "Battle_Stage" AS "battle_stage",
    "Role" AS "role",
    "Order" AS "order",
    "Location" AS "location",
    "Badge_Name" AS "badge_name",
    "Badge_Slug" AS "badge_slug",
    "Trainer_Name" AS "trainer_name",
    "Trainer_Slug" AS "trainer_slug",
    "Team_Variant" AS "team_variant",
    "Specialty_Type" AS "specialty_type",
    "Battle_Gimmick" AS "battle_gimmick",
    "Team_Size" AS "team_size",
    "Ace_Pokemon" AS "ace_pokemon",
    "Ace_Pokemon_Slug" AS "ace_pokemon_slug",
    "Ace_Level" AS "ace_level",
    "Avg_Level" AS "avg_level",
    "Team_Summary" AS "team_summary",
    "Team_JSON" AS "team_json",
    "Multi_Battle" AS "multi_battle"
   FROM "public"."PokemonTrainers";

ALTER VIEW "public"."pokemon_trainers" OWNER TO "postgres";

CREATE TABLE IF NOT EXISTS "public"."smogon_stats" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tier" "text" NOT NULL,
    "date" "text",
    "name" "text" NOT NULL,
    "usage_percent" numeric(5,2),
    "raw_count" integer,
    "items" "jsonb",
    "abilities" "jsonb",
    "moves" "jsonb",
    "teammates" "jsonb",
    "checks_and_counters" "jsonb",
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "spreads" "jsonb",
    "avg_weight" numeric,
    "viability_ceiling" integer,
    "tera_types" "jsonb",
    "name_key" "text" GENERATED ALWAYS AS ("lower"("name")) STORED,
    "date_month" "date" NOT NULL,
    "game" "text" DEFAULT 'sv'::"text" NOT NULL,
    CONSTRAINT "smogon_stats_game" CHECK (("game" = ANY (ARRAY['sv'::"text", 'champions'::"text"])))
);

ALTER TABLE "public"."smogon_stats" OWNER TO "postgres";

CREATE TABLE IF NOT EXISTS "public"."teams" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "pokemons" "jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "ruleset" "text" DEFAULT 'smogon'::"text" NOT NULL,
    "format_id" "text",
    CONSTRAINT "teams_name_length" CHECK ((("char_length"("name") >= 1) AND ("char_length"("name") <= 60))),
    CONSTRAINT "teams_pokemons_shape" CHECK ((("jsonb_typeof"("pokemons") = 'array'::"text") AND ("jsonb_array_length"("pokemons") <= 6) AND ("pg_column_size"("pokemons") < 16384))),
    CONSTRAINT "teams_ruleset" CHECK (((("ruleset" = 'smogon'::"text") AND ("format_id" IS NULL)) OR (("ruleset" = 'champions'::"text") AND ("format_id" IS NOT NULL))))
);

ALTER TABLE "public"."teams" OWNER TO "postgres";

CREATE TABLE IF NOT EXISTS "public"."user_builds" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "pokemon_name" "text" NOT NULL,
    "build" "jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "user_builds_build_check" CHECK ((("jsonb_typeof"("build") = 'object'::"text") AND ("pg_column_size"("build") < 4096))),
    CONSTRAINT "user_builds_name_check" CHECK ((("char_length"("name") >= 1) AND ("char_length"("name") <= 60))),
    CONSTRAINT "user_builds_pokemon_name_check" CHECK ((("char_length"("pokemon_name") >= 1) AND ("char_length"("pokemon_name") <= 60)))
);

ALTER TABLE "public"."user_builds" OWNER TO "postgres";

CREATE TABLE IF NOT EXISTS "public"."user_favorites" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "pokemon_name" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    CONSTRAINT "user_favorites_pokemon_name_length" CHECK ((("char_length"("pokemon_name") >= 1) AND ("char_length"("pokemon_name") <= 60)))
);

ALTER TABLE "public"."user_favorites" OWNER TO "postgres";

CREATE TABLE IF NOT EXISTS "public"."user_history" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "pokemon_name" "text" NOT NULL,
    "viewed_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    CONSTRAINT "user_history_pokemon_name_length" CHECK ((("char_length"("pokemon_name") >= 1) AND ("char_length"("pokemon_name") <= 60)))
);

ALTER TABLE "public"."user_history" OWNER TO "postgres";

CREATE TABLE IF NOT EXISTS "public"."user_profiles" (
    "user_id" "uuid" NOT NULL,
    "pokemon_id" integer DEFAULT 25 NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "icon_style" "text" DEFAULT 'official'::"text" NOT NULL,
    CONSTRAINT "user_profiles_icon_style" CHECK (("icon_style" = ANY (ARRAY['official'::"text", '2d'::"text"]))),
    CONSTRAINT "user_profiles_pokemon_id_check" CHECK ((("pokemon_id" >= 1) AND ("pokemon_id" <= 1025)))
);

ALTER TABLE "public"."user_profiles" OWNER TO "postgres";

CREATE TABLE IF NOT EXISTS "public"."user_settings" (
    "user_id" "uuid" NOT NULL,
    "theme" "text" DEFAULT 'smeargle'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "display_name" "text",
    "default_format" "text" DEFAULT 'ou'::"text" NOT NULL,
    "default_league_game" "text",
    "default_level" smallint DEFAULT 100 NOT NULL,
    "sprite_style" "text" DEFAULT '3d-animated'::"text" NOT NULL,
    "shiny_sprites" boolean DEFAULT false NOT NULL,
    "home_section" "text" DEFAULT 'pokedex'::"text" NOT NULL,
    "reduce_motion" boolean DEFAULT false NOT NULL,
    "font_scale" "text" DEFAULT 'normal'::"text" NOT NULL,
    "dex_mode" boolean DEFAULT false NOT NULL,
    "dex_registered" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "show_forms" boolean DEFAULT true NOT NULL,
    "compare_view" "text" DEFAULT 'bars'::"text" NOT NULL,
    "compare_tier" "text" DEFAULT 'gen9ou'::"text" NOT NULL,
    "pokedex_sort" "text",
    "pokedex_view" "text",
    "default_dex_game" "text",
    "sheet_tab" "text" DEFAULT 'overview'::"text" NOT NULL,
    "units" "text" DEFAULT 'metric'::"text" NOT NULL,
    "damage_display" "text" DEFAULT 'percent'::"text" NOT NULL,
    "default_spread" "text" DEFAULT 'none'::"text" NOT NULL,
    "high_contrast" boolean DEFAULT false NOT NULL,
    "gender" "text" DEFAULT 'male'::"text" NOT NULL,
    "height_cm" smallint,
    "female_sprites" boolean DEFAULT false NOT NULL,
    "moves_game" "text",
    "grid_sprite_style" "text" DEFAULT '2d'::"text" NOT NULL,
    "favorites_board" "jsonb",
    CONSTRAINT "user_settings_compare_tier_check" CHECK (("compare_tier" ~ '^gen9[a-z0-9]+$'::"text")),
    CONSTRAINT "user_settings_compare_view_check" CHECK (("compare_view" = ANY (ARRAY['bars'::"text", 'hexagon'::"text"]))),
    CONSTRAINT "user_settings_damage_display_check" CHECK (("damage_display" = ANY (ARRAY['percent'::"text", 'hp'::"text"]))),
    CONSTRAINT "user_settings_default_dex_game_check" CHECK (("char_length"("default_dex_game") <= 60)),
    CONSTRAINT "user_settings_default_format" CHECK (("default_format" = ANY (ARRAY['ou'::"text", 'vgc'::"text", 'doubles'::"text"]))),
    CONSTRAINT "user_settings_default_league_game_length" CHECK ((("default_league_game" IS NULL) OR (("char_length"("default_league_game") >= 1) AND ("char_length"("default_league_game") <= 60)))),
    CONSTRAINT "user_settings_default_level" CHECK (("default_level" = ANY (ARRAY[50, 100]))),
    CONSTRAINT "user_settings_default_spread_check" CHECK (("default_spread" = ANY (ARRAY['none'::"text", 'offense'::"text", 'bulk'::"text", 'smogon'::"text"]))),
    CONSTRAINT "user_settings_dex_registered_size" CHECK ((("cardinality"("dex_registered") <= 2000) AND ("pg_column_size"("dex_registered") < 65536))),
    CONSTRAINT "user_settings_display_name_length" CHECK ((("display_name" IS NULL) OR (("char_length"("btrim"("display_name")) >= 1) AND ("char_length"("btrim"("display_name")) <= 40)))),
    CONSTRAINT "user_settings_favorites_board_check" CHECK ((("favorites_board" IS NULL) OR (("jsonb_typeof"("favorites_board") = 'object'::"text") AND ("pg_column_size"("favorites_board") < 65536)))),
    CONSTRAINT "user_settings_font_scale" CHECK (("font_scale" = ANY (ARRAY['normal'::"text", 'large'::"text", 'larger'::"text"]))),
    CONSTRAINT "user_settings_gender_check" CHECK (("gender" = ANY (ARRAY['male'::"text", 'female'::"text"]))),
    CONSTRAINT "user_settings_grid_sprite_style_check" CHECK (("grid_sprite_style" = ANY (ARRAY['2d'::"text", 'official'::"text", 'home'::"text"]))),
    CONSTRAINT "user_settings_height_cm_check" CHECK ((("height_cm" >= 50) AND ("height_cm" <= 250))),
    CONSTRAINT "user_settings_home_section" CHECK (("home_section" = ANY (ARRAY['pokedex'::"text", 'movimentos'::"text", 'habilidades'::"text", 'itens'::"text", 'tipos'::"text", 'treinadores'::"text", 'times'::"text", 'calculadora'::"text"]))),
    CONSTRAINT "user_settings_moves_game_check" CHECK (("char_length"("moves_game") <= 60)),
    CONSTRAINT "user_settings_pokedex_sort_check" CHECK (("pokedex_sort" = ANY (ARRAY['number'::"text", 'name'::"text", 'name-desc'::"text", 'total'::"text", 'hp'::"text", 'attack'::"text", 'defense'::"text", 'sp-attack'::"text", 'sp-defense'::"text", 'speed'::"text"]))),
    CONSTRAINT "user_settings_pokedex_view_check" CHECK (("pokedex_view" = ANY (ARRAY['grid'::"text", 'list'::"text"]))),
    CONSTRAINT "user_settings_sheet_tab_check" CHECK (("sheet_tab" = ANY (ARRAY['overview'::"text", 'competitive'::"text", 'moves'::"text", 'builds'::"text"]))),
    CONSTRAINT "user_settings_sprite_style" CHECK (("sprite_style" = ANY (ARRAY['2d'::"text", '2d-animated'::"text", '3d-animated'::"text", 'home'::"text", 'static'::"text"]))),
    CONSTRAINT "user_settings_theme_chk" CHECK (("theme" = ANY (ARRAY['smeargle'::"text", 'wailord'::"text", 'empoleon'::"text", 'groudon'::"text", 'zoroark'::"text", 'chandelure'::"text", 'serperior'::"text", 'pikachu'::"text", 'sylveon'::"text", 'haxorus'::"text", 'heracross'::"text", 'darkrai'::"text", 'aggron'::"text", 'ninetales-shiny'::"text", 'staraptor'::"text", 'maushold'::"text", 'delibird'::"text", 'scorbunny'::"text", 'alcremie'::"text", 'trevenant-shiny'::"text"]))),
    CONSTRAINT "user_settings_units_check" CHECK (("units" = ANY (ARRAY['metric'::"text", 'imperial'::"text"])))
);

ALTER TABLE "public"."user_settings" OWNER TO "postgres";

COMMENT ON TABLE "public"."user_settings" IS 'Preferências de conta (tema do site etc.). Uma linha por usuário; criada no primeiro upsert.';

ALTER TABLE ONLY "public"."PokemonTrainers"
    ADD CONSTRAINT "PokemonTrainers_pkey" PRIMARY KEY ("Card_ID");

ALTER TABLE ONLY "public"."champions_formats"
    ADD CONSTRAINT "champions_formats_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."champions_roster"
    ADD CONSTRAINT "champions_roster_format_id_pokemon_key" UNIQUE ("format_id", "pokemon");

ALTER TABLE ONLY "public"."champions_team_summary"
    ADD CONSTRAINT "champions_team_summary_pkey" PRIMARY KEY ("format_id");

ALTER TABLE ONLY "public"."champions_teams"
    ADD CONSTRAINT "champions_teams_tournament_id_player_id_key" UNIQUE ("tournament_id", "player_id");

ALTER TABLE ONLY "public"."champions_tournaments"
    ADD CONSTRAINT "champions_tournaments_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."champions_usage_snapshots"
    ADD CONSTRAINT "champions_usage_snapshots_format_id_snapshot_date_pokemon_key" UNIQUE ("format_id", "snapshot_date", "pokemon");

ALTER TABLE ONLY "public"."champions_win_rates"
    ADD CONSTRAINT "champions_win_rates_format_id_pokemon_date_month_key" UNIQUE ("format_id", "pokemon", "date_month");

ALTER TABLE ONLY "public"."smogon_stats"
    ADD CONSTRAINT "smogon_stats_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."teams"
    ADD CONSTRAINT "teams_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."smogon_stats"
    ADD CONSTRAINT "unique_pokemon_format_date_month" UNIQUE ("name", "tier", "date_month");

ALTER TABLE ONLY "public"."smogon_stats"
    ADD CONSTRAINT "unique_pokemon_format_month" UNIQUE ("name", "tier", "date");

ALTER TABLE ONLY "public"."user_builds"
    ADD CONSTRAINT "user_builds_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."user_favorites"
    ADD CONSTRAINT "user_favorites_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."user_favorites"
    ADD CONSTRAINT "user_favorites_user_id_pokemon_name_key" UNIQUE ("user_id", "pokemon_name");

ALTER TABLE ONLY "public"."user_history"
    ADD CONSTRAINT "user_history_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."user_profiles"
    ADD CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("user_id");

ALTER TABLE ONLY "public"."user_settings"
    ADD CONSTRAINT "user_settings_pkey" PRIMARY KEY ("user_id");

CREATE INDEX "idx_champions_builds_format" ON "public"."champions_builds" USING "btree" ("format_id", "teams" DESC);

CREATE INDEX "idx_champions_builds_species" ON "public"."champions_builds" USING "btree" ("format_id", "species");

CREATE INDEX "idx_champions_teams_format_rank" ON "public"."champions_teams" USING "btree" ("format_id", "top_rank");

CREATE INDEX "idx_champions_tournaments_format_date" ON "public"."champions_tournaments" USING "btree" ("format_id", "date" DESC);

CREATE INDEX "idx_champions_usage_snapshots_format_date" ON "public"."champions_usage_snapshots" USING "btree" ("format_id", "snapshot_date" DESC);

CREATE INDEX "idx_smogon_query" ON "public"."smogon_stats" USING "btree" ("tier", "date", "usage_percent" DESC);

CREATE INDEX "idx_smogon_query_month" ON "public"."smogon_stats" USING "btree" ("tier", "date_month", "usage_percent" DESC);

CREATE INDEX "idx_smogon_stats_tier_name_key" ON "public"."smogon_stats" USING "btree" ("tier", "name_key", "date" DESC);

CREATE INDEX "idx_smogon_stats_tier_name_key_month" ON "public"."smogon_stats" USING "btree" ("tier", "name_key", "date_month" DESC);

CREATE INDEX "pokemon_trainers_lookup_idx" ON "public"."PokemonTrainers" USING "btree" ("Trainer_Slug", "Games_Label", "Battle_Stage", "Order");

CREATE INDEX "teams_user_id_idx" ON "public"."teams" USING "btree" ("user_id");

CREATE INDEX "user_builds_user_idx" ON "public"."user_builds" USING "btree" ("user_id", "created_at" DESC);

CREATE INDEX "user_history_user_id_idx" ON "public"."user_history" USING "btree" ("user_id");

CREATE OR REPLACE TRIGGER "smogon_stats_sync_month" BEFORE INSERT OR UPDATE ON "public"."smogon_stats" FOR EACH ROW EXECUTE FUNCTION "public"."smogon_stats_sync_month"();

CREATE OR REPLACE TRIGGER "teams_keep_ruleset" BEFORE UPDATE ON "public"."teams" FOR EACH ROW EXECUTE FUNCTION "public"."teams_keep_ruleset"();

CREATE OR REPLACE TRIGGER "teams_limit" BEFORE INSERT ON "public"."teams" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_teams_limit"();

CREATE OR REPLACE TRIGGER "user_builds_limit" BEFORE INSERT ON "public"."user_builds" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_user_builds_limit"();

CREATE OR REPLACE TRIGGER "user_builds_set_updated_at" BEFORE UPDATE ON "public"."user_builds" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();

CREATE OR REPLACE TRIGGER "user_favorites_limit" BEFORE INSERT ON "public"."user_favorites" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_user_favorites_limit"();

CREATE OR REPLACE TRIGGER "user_history_trim" AFTER INSERT ON "public"."user_history" FOR EACH ROW EXECUTE FUNCTION "public"."trim_user_history"();

CREATE OR REPLACE TRIGGER "user_settings_set_updated_at" BEFORE UPDATE ON "public"."user_settings" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();

ALTER TABLE ONLY "public"."champions_builds"
    ADD CONSTRAINT "champions_builds_format_id_fkey" FOREIGN KEY ("format_id") REFERENCES "public"."champions_formats"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."champions_roster"
    ADD CONSTRAINT "champions_roster_format_id_fkey" FOREIGN KEY ("format_id") REFERENCES "public"."champions_formats"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."champions_team_summary"
    ADD CONSTRAINT "champions_team_summary_format_id_fkey" FOREIGN KEY ("format_id") REFERENCES "public"."champions_formats"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."champions_teams"
    ADD CONSTRAINT "champions_teams_format_id_fkey" FOREIGN KEY ("format_id") REFERENCES "public"."champions_formats"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."champions_teams"
    ADD CONSTRAINT "champions_teams_tournament_id_fkey" FOREIGN KEY ("tournament_id") REFERENCES "public"."champions_tournaments"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."champions_tournaments"
    ADD CONSTRAINT "champions_tournaments_format_id_fkey" FOREIGN KEY ("format_id") REFERENCES "public"."champions_formats"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."champions_usage_snapshots"
    ADD CONSTRAINT "champions_usage_snapshots_format_id_fkey" FOREIGN KEY ("format_id") REFERENCES "public"."champions_formats"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."champions_win_rates"
    ADD CONSTRAINT "champions_win_rates_format_id_fkey" FOREIGN KEY ("format_id") REFERENCES "public"."champions_formats"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."teams"
    ADD CONSTRAINT "teams_format_id_fkey" FOREIGN KEY ("format_id") REFERENCES "public"."champions_formats"("id");

ALTER TABLE ONLY "public"."teams"
    ADD CONSTRAINT "teams_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."user_builds"
    ADD CONSTRAINT "user_builds_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."user_favorites"
    ADD CONSTRAINT "user_favorites_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."user_history"
    ADD CONSTRAINT "user_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."user_profiles"
    ADD CONSTRAINT "user_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."user_settings"
    ADD CONSTRAINT "user_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;

ALTER TABLE "public"."PokemonTrainers" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuário atualiza as próprias configurações" ON "public"."user_settings" FOR UPDATE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id")) WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "Usuário cria as próprias configurações" ON "public"."user_settings" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "Usuário vê as próprias configurações" ON "public"."user_settings" FOR SELECT TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "Usuários podem adicionar favoritos" ON "public"."user_favorites" FOR INSERT WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "Usuários podem atualizar o próprio perfil" ON "public"."user_profiles" FOR UPDATE USING ((( SELECT "auth"."uid"() AS "uid") = "user_id")) WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "Usuários podem atualizar seus próprios times" ON "public"."teams" FOR UPDATE USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "Usuários podem criar o próprio perfil" ON "public"."user_profiles" FOR INSERT WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "Usuários podem criar seus próprios times" ON "public"."teams" FOR INSERT WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "Usuários podem deletar seus próprios times" ON "public"."teams" FOR DELETE USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "Usuários podem inserir no próprio histórico" ON "public"."user_history" FOR INSERT WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "Usuários podem limpar o próprio histórico" ON "public"."user_history" FOR DELETE USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "Usuários podem remover favoritos" ON "public"."user_favorites" FOR DELETE USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "Usuários podem ver o próprio histórico" ON "public"."user_history" FOR SELECT USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "Usuários podem ver o próprio perfil" ON "public"."user_profiles" FOR SELECT USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "Usuários podem ver os próprios favoritos" ON "public"."user_favorites" FOR SELECT USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "Usuários podem ver seus próprios times" ON "public"."teams" FOR SELECT USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

ALTER TABLE "public"."champions_builds" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "champions_builds_public_read" ON "public"."champions_builds" FOR SELECT TO "authenticated", "anon" USING (true);

ALTER TABLE "public"."champions_formats" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "champions_formats_public_read" ON "public"."champions_formats" FOR SELECT TO "authenticated", "anon" USING (true);

ALTER TABLE "public"."champions_roster" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "champions_roster_public_read" ON "public"."champions_roster" FOR SELECT TO "authenticated", "anon" USING (true);

ALTER TABLE "public"."champions_team_summary" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "champions_team_summary_public_read" ON "public"."champions_team_summary" FOR SELECT TO "authenticated", "anon" USING (true);

ALTER TABLE "public"."champions_teams" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "champions_teams_public_read" ON "public"."champions_teams" FOR SELECT TO "authenticated", "anon" USING (true);

ALTER TABLE "public"."champions_tournaments" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "champions_tournaments_public_read" ON "public"."champions_tournaments" FOR SELECT TO "authenticated", "anon" USING (true);

ALTER TABLE "public"."champions_usage_snapshots" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "champions_usage_snapshots_public_read" ON "public"."champions_usage_snapshots" FOR SELECT TO "authenticated", "anon" USING (true);

ALTER TABLE "public"."champions_win_rates" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "champions_win_rates_public_read" ON "public"."champions_win_rates" FOR SELECT TO "authenticated", "anon" USING (true);

CREATE POLICY "pokemon_trainers_public_read" ON "public"."PokemonTrainers" FOR SELECT TO "authenticated", "anon" USING (true);

ALTER TABLE "public"."smogon_stats" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "smogon_stats_public_read" ON "public"."smogon_stats" FOR SELECT TO "authenticated", "anon" USING (true);

ALTER TABLE "public"."teams" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."user_builds" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_builds_delete" ON "public"."user_builds" FOR DELETE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "user_builds_insert" ON "public"."user_builds" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "user_builds_select" ON "public"."user_builds" FOR SELECT TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

CREATE POLICY "user_builds_update" ON "public"."user_builds" FOR UPDATE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id")) WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

ALTER TABLE "public"."user_favorites" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."user_history" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."user_profiles" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."user_settings" ENABLE ROW LEVEL SECURITY;

ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";

GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";

REVOKE ALL ON FUNCTION "public"."delete_own_account"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."delete_own_account"() TO "authenticated";

REVOKE ALL ON FUNCTION "public"."enforce_teams_limit"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "public"."enforce_user_builds_limit"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "public"."enforce_user_favorites_limit"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "public"."rls_auto_enable"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "public"."set_updated_at"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "public"."teams_keep_ruleset"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "public"."trim_user_history"() FROM PUBLIC;

GRANT SELECT,MAINTAIN ON TABLE "public"."PokemonTrainers" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."PokemonTrainers" TO "authenticated";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."PokemonTrainers" TO "service_role";

GRANT SELECT,MAINTAIN ON TABLE "public"."champions_builds" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."champions_builds" TO "authenticated";
GRANT ALL ON TABLE "public"."champions_builds" TO "service_role";

GRANT SELECT,MAINTAIN ON TABLE "public"."champions_formats" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."champions_formats" TO "authenticated";
GRANT ALL ON TABLE "public"."champions_formats" TO "service_role";

GRANT SELECT,MAINTAIN ON TABLE "public"."champions_roster" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."champions_roster" TO "authenticated";
GRANT ALL ON TABLE "public"."champions_roster" TO "service_role";

GRANT SELECT,MAINTAIN ON TABLE "public"."champions_team_summary" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."champions_team_summary" TO "authenticated";
GRANT ALL ON TABLE "public"."champions_team_summary" TO "service_role";

GRANT SELECT,MAINTAIN ON TABLE "public"."champions_teams" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."champions_teams" TO "authenticated";
GRANT ALL ON TABLE "public"."champions_teams" TO "service_role";

GRANT SELECT,MAINTAIN ON TABLE "public"."champions_tournaments" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."champions_tournaments" TO "authenticated";
GRANT ALL ON TABLE "public"."champions_tournaments" TO "service_role";

GRANT SELECT,MAINTAIN ON TABLE "public"."champions_usage_snapshots" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."champions_usage_snapshots" TO "authenticated";
GRANT ALL ON TABLE "public"."champions_usage_snapshots" TO "service_role";

GRANT SELECT,MAINTAIN ON TABLE "public"."champions_win_rates" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."champions_win_rates" TO "authenticated";
GRANT ALL ON TABLE "public"."champions_win_rates" TO "service_role";

GRANT SELECT,MAINTAIN ON TABLE "public"."pokemon_trainers" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."pokemon_trainers" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."pokemon_trainers" TO "service_role";

GRANT SELECT,MAINTAIN ON TABLE "public"."smogon_stats" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."smogon_stats" TO "authenticated";
GRANT ALL ON TABLE "public"."smogon_stats" TO "service_role";

GRANT MAINTAIN ON TABLE "public"."teams" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."teams" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."teams" TO "service_role";

GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."user_builds" TO "service_role";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."user_builds" TO "authenticated";

GRANT MAINTAIN ON TABLE "public"."user_favorites" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN ON TABLE "public"."user_favorites" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."user_favorites" TO "service_role";

GRANT MAINTAIN ON TABLE "public"."user_history" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN ON TABLE "public"."user_history" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."user_history" TO "service_role";

GRANT SELECT,INSERT,MAINTAIN,UPDATE ON TABLE "public"."user_profiles" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."user_profiles" TO "service_role";

GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."user_settings" TO "service_role";
GRANT SELECT,INSERT,UPDATE ON TABLE "public"."user_settings" TO "authenticated";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT MAINTAIN ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT MAINTAIN ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "service_role";

-- O dump não traz event triggers: este liga a RLS em toda tabela nova do schema public.
CREATE EVENT TRIGGER "ensure_rls" ON ddl_command_end
    WHEN TAG IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
    EXECUTE FUNCTION "public"."rls_auto_enable"();

-- O dump esvazia o search_path da sessão: as migrations seguintes começam com o padrão.
RESET ALL;

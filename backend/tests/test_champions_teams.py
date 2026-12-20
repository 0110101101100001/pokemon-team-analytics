import math
from datetime import datetime, timezone

import pytest

from app.services.champions_teams import (
    archetypes_of,
    combos,
    highlights,
    mega_stats,
    normalize_member,
    rank_top,
    summarize,
    team_score,
    window_teams,
)
from tests.champions_fixtures import member, showdown_data

NOW = datetime(2026, 12, 19, tzinfo=timezone.utc)


def test_mega_comes_from_the_stone_not_the_name():
    data = showdown_data()
    raw = {"id": "charizard", "name": "Charizard", "item": "Charizardite Y", "ability": "Blaze",
           "attacks": ["Heat Wave", "Protect"], "nature": "Timid"}
    normalized = normalize_member(raw, data)
    assert normalized["species"] == "Charizard"
    assert normalized["form"] == "Charizard-Mega-Y"
    assert normalized["mega"] is True
    assert normalized["effective_ability"] == "Drought"
    assert normalized["ability"] == "Blaze"


def test_names_follow_showdown_spelling_so_builds_do_not_split():
    data = showdown_data()
    raw = {"id": "charizard", "item": "charizardite y", "ability": "blaze", "nature": "timid",
           "attacks": ["heat wave", "Protect", "Unknown Move"]}
    normalized = normalize_member(raw, data)
    assert (normalized["item"], normalized["ability"], normalized["nature"]) == ("Charizardite Y", "Blaze", "Timid")
    assert normalized["moves"] == ["Heat Wave", "Protect", "Unknown Move"]


def test_mega_from_either_spelling_of_the_species():
    data = showdown_data()
    eternal = normalize_member({"id": "floette-eternal", "item": "Floettite", "attacks": []}, data)
    plain = normalize_member({"id": "floette", "item": "floettite", "attacks": []}, data)
    assert eternal["form"] == plain["form"] == "Floette-Mega"
    assert (eternal["species"], plain["species"]) == ("Floette-Eternal", "Floette")
    assert plain["item"] == "Floettite"


def test_stone_of_another_species_is_just_an_item():
    normalized = normalize_member({"id": "raichu", "item": "Charizardite Y", "attacks": []}, showdown_data())
    assert normalized["form"] == "Raichu" and normalized["mega"] is False


def test_limitless_form_ids_resolve():
    normalized = normalize_member({"id": "indeedee-f", "name": "Indeedee ♀", "attacks": []}, showdown_data())
    assert normalized["species"] == "Indeedee-F"


def test_unknown_species_is_dropped():
    assert normalize_member({"id": "missingno", "attacks": []}, showdown_data()) is None


@pytest.mark.parametrize("team, expected", [
    ([member("Whimsicott", ["Tailwind"])], ["tailwind"]),
    ([member("Farigiraf", ["Trick Room"])], ["trick_room"]),
    ([member("Torkoal", ["Protect"])], ["sun"]),
    ([member("Charizard", ["Protect"], item="Charizardite Y")], ["sun"]),
    ([member("Charizard", ["Protect"], item="Charizardite X")], []),
    ([member("Pelipper", ["Tailwind"])], ["tailwind", "rain"]),
    ([member("Gengar", ["Perish Song"], item="Gengarite")], ["perish_trap"]),
    ([member("Gengar", ["Perish Song"])], []),
    ([member("Whimsicott", ["Perish Song"]), member("Incineroar", ["Block"])], ["perish_trap"]),
])
def test_archetype_rules(team, expected):
    assert archetypes_of(team) == expected


def test_team_can_have_several_archetypes():
    team = [member("Whimsicott", ["Tailwind"]), member("Farigiraf", ["Trick Room"]), member("Torkoal", [])]
    assert archetypes_of(team) == ["tailwind", "trick_room", "sun"]


def test_score_formula():
    assert team_score(6, 2, 128, 1) == pytest.approx(0.75 * 7 * 1.0)
    assert team_score(6, 2, 128, 3) == pytest.approx(0.75 * 7 * 0.9)
    assert team_score(6, 2, 128, 8) == pytest.approx(0.75 * 7 * 0.8)
    assert team_score(6, 2, 128, 9) == pytest.approx(0.75 * 7 * 0.6)
    assert team_score(6, 2, 128, None) == pytest.approx(0.75 * 7 * 0.6)
    assert team_score(3, 1, 20, 1) == pytest.approx(0.75 * math.log2(20))
    assert team_score(0, 0, 64, 1) == 0


def _team(tournament_id, player, pokemon, wins=5, losses=2, placing=None):
    return {"tournament_id": tournament_id, "player_id": player, "pokemon": pokemon, "wins": wins,
            "losses": losses, "placing": placing, "archetypes": archetypes_of(pokemon)}


TOURNAMENTS = {
    "big": {"id": "big", "players": 128, "date": "2026-12-15T18:00:00Z"},
    "small": {"id": "small", "players": 12, "date": "2026-12-15T18:00:00Z"},
    "old": {"id": "old", "players": 200, "date": "2026-11-01T18:00:00Z"},
}


def test_window_keeps_recent_tournaments_with_16_players():
    teams = [_team("big", "a", []), _team("small", "b", []), _team("old", "c", [])]
    assert [team["player_id"] for team in window_teams(teams, TOURNAMENTS, NOW)] == ["a"]


def test_rank_top_orders_by_score():
    teams = window_teams([
        _team("big", "loser", [], wins=2, losses=5),
        _team("big", "winner", [], wins=7, losses=1, placing=1),
        _team("big", "middle", [], wins=5, losses=2, placing=6),
    ], TOURNAMENTS, NOW)
    assert [team["player_id"] for team in rank_top(teams)] == ["winner", "middle", "loser"]


def test_pairs_and_cores_are_shares_of_all_teams_with_megas_grouped():
    teams = [
        {"pokemon": [member("Charizard", [], item="Charizardite Y"), member("Incineroar", []),
                     member("Rillaboom", [])]},
        {"pokemon": [member("Charizard", []), member("Incineroar", []), member("Rillaboom", [])]},
        {"pokemon": [member("Charizard", [], item="Charizardite X"), member("Incineroar", [])]},
        {"pokemon": [member("Heatran", []), member("Whimsicott", [])]},
    ]
    pairs = combos(teams, 2, 8)
    assert pairs[0] == {"pokemon": ["Charizard", "Incineroar"], "teams": 3, "percent": 75.0}
    cores = combos(teams, 3, 6)
    assert cores[0] == {"pokemon": ["Charizard", "Incineroar", "Rillaboom"], "teams": 2, "percent": 50.0}


def test_highlights_count_megas_by_form_and_species_by_base():
    top = [
        {"pokemon": [member("Charizard", [], item="Charizardite Y"), member("Incineroar", [])]},
        {"pokemon": [member("Charizard", [], item="Charizardite Y"), member("Rillaboom", [])]},
        {"pokemon": [member("Charizard", []), member("Raichu", [], item="Raichunite Y")]},
    ]
    result = highlights(top)
    assert result["top_pokemon"] == {"pokemon": "Charizard", "percent": 100.0}
    assert result["top_mega"] == {"pokemon": "Charizard-Mega-Y", "percent": 66.7}


def test_mega_share_counts_every_team_with_the_species():
    teams = [
        {"pokemon": [member("Charizard", [], item="Charizardite Y")], "wins": 6, "losses": 2},
        {"pokemon": [member("Charizard", [], item="Charizardite Y")], "wins": 3, "losses": 3},
        {"pokemon": [member("Charizard", [], item="Charizardite X")], "wins": 1, "losses": 4},
        {"pokemon": [member("Charizard", [])], "wins": 5, "losses": 1},
        {"pokemon": [member("Heatran", [])], "wins": 4, "losses": 2},
    ]
    y, x = mega_stats(teams)
    assert (y["form"], y["teams"], y["percent"], y["share"], y["win_rate"]) == ("Charizard-Mega-Y", 2, 40.0, 50.0, 64.3)
    assert (x["form"], x["share"]) == ("Charizard-Mega-X", 25.0)


def test_summary_archetypes_can_sum_past_100_percent():
    both = [member("Whimsicott", ["Tailwind"]), member("Farigiraf", ["Trick Room"])]
    teams = [
        _team("big", "a", both, wins=7, losses=0, placing=1),
        _team("big", "b", [member("Whimsicott", ["Tailwind"])], wins=4, losses=3),
    ]
    summary = summarize(teams, TOURNAMENTS, NOW)
    shares = {row["key"]: row for row in summary["archetypes"]}
    assert shares["tailwind"]["percent"] == 100.0
    assert shares["trick_room"]["percent"] == 50.0
    assert shares["tailwind"]["example"] == {"tournament_id": "big", "player_id": "a"}
    assert summary["teams"] == 2 and summary["tournaments"] == 1

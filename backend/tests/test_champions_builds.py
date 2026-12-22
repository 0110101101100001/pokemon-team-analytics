import pytest

from app.services.champions_builds import build_key, compute_builds, coverage
from app.services.type_chart import effectiveness
from tests.champions_fixtures import member, showdown_data

RILLA_MOVES = ["Grassy Glide", "Wood Hammer", "High Horsepower", "Fake Out"]


def test_build_key_ignores_move_order_and_nature():
    a = member("Rillaboom", RILLA_MOVES, item="Miracle Seed", nature="Adamant")
    b = member("Rillaboom", list(reversed(RILLA_MOVES)), item="Miracle Seed", nature="Jolly")
    assert build_key(a) == build_key(b)


def test_coverage_against_incineroar_and_heatran():
    targets = [{"form": "Incineroar", "ability": "Intimidate"}, {"form": "Heatran", "ability": "Flash Fire"}]
    result = coverage(RILLA_MOVES, targets, showdown_data())
    # High Horsepower acerta os dois com 2× (Heatran leva 4×); o Fake Out não entra.
    assert result == {"super_effective": ["Incineroar", "Heatran"], "resisted": []}


def test_coverage_resisted_counts_immunity_and_ignores_fake_out():
    targets = [{"form": "Heatran", "ability": "Flash Fire"}, {"form": "Rotom-Wash", "ability": "Levitate"}]
    result = coverage(["Flare Blitz", "Fake Out", "Protect"], targets, showdown_data())
    assert result == {"super_effective": [], "resisted": ["Heatran", "Rotom-Wash"]}


def test_coverage_with_only_status_moves_is_empty():
    result = coverage(["Protect", "Tailwind"], [{"form": "Heatran", "ability": "Flash Fire"}], showdown_data())
    assert result == {"super_effective": [], "resisted": []}


@pytest.mark.parametrize("move_type, types, ability, expected", [
    ("Ground", ["Fire", "Steel"], "Flash Fire", 4),
    ("Ground", ["Electric", "Water"], "Levitate", 0),
    ("Fire", ["Fire", "Steel"], "Flash Fire", 0),
    ("Ice", ["Normal"], "Thick Fat", 0.5),
    ("Normal", ["Ghost"], "", 0),
])
def test_effectiveness_with_abilities(move_type, types, ability, expected):
    assert effectiveness(move_type, types, ability) == expected


def _teams():
    """40 times com a Rillaboom de Grassy Glide (24 vitórias, 16 derrotas) e 30 com a de U-turn (21-9)."""
    teams = []
    for index in range(40):
        teams.append({"wins": 6 if index < 24 else 0, "losses": 0 if index < 24 else 4, "pokemon": [
            member("Rillaboom", RILLA_MOVES, item="Miracle Seed"), member("Incineroar", ["Fake Out"])]})
    for index in range(30):
        teams.append({"wins": 7 if index < 21 else 0, "losses": 0 if index < 21 else 3, "pokemon": [
            member("Rillaboom", ["Grassy Glide", "U-turn", "Fake Out", "Protect"], item="Assault Vest"),
            member("Heatran", ["Flare Blitz"])]})
    return teams


def test_builds_split_sets_of_the_same_species():
    builds = compute_builds(_teams(), showdown_data())
    rilla = [build for build in builds if build["form"] == "Rillaboom"]
    assert [build["teams"] for build in rilla] == [40, 30]
    assert sum(build["share_of_species"] for build in rilla) <= 100
    assert rilla[0]["share_of_species"] == pytest.approx(57.14, abs=0.01)


def test_win_delta_is_against_the_species_average():
    builds = {tuple(b["moves"]): b for b in compute_builds(_teams(), showdown_data()) if b["form"] == "Rillaboom"}
    first = builds[tuple(sorted(RILLA_MOVES))]
    second = builds[tuple(sorted(["Grassy Glide", "U-turn", "Fake Out", "Protect"]))]
    species = (144 + 147) / (144 + 147 + 64 + 27) * 100
    assert first["win_rate"] == pytest.approx(144 / 208 * 100, abs=0.01)
    assert first["win_delta"] == pytest.approx(first["win_rate"] - species, abs=0.02)
    # Uma build acima e outra abaixo da média da espécie.
    assert first["win_delta"] * second["win_delta"] < 0


def test_builds_below_the_minimum_sample_are_dropped():
    # Os 4 times de U-turn e da Heatran ficam abaixo dos 5.
    builds = compute_builds(_teams()[:44], showdown_data())
    assert sorted((build["form"], build["teams"]) for build in builds) == [("Incineroar", 40), ("Rillaboom", 40)]


def test_mega_build_uses_the_mega_form_and_the_stone_as_item():
    teams = [{"wins": 1, "losses": 1, "pokemon": [member("Charizard", ["Weather Ball"], item="Charizardite Y")]}]
    [build] = compute_builds(teams, showdown_data(), min_teams=1)
    assert (build["form"], build["species"], build["item"], build["mega"]) == (
        "Charizard-Mega-Y", "Charizard", "Charizardite Y", True)


def test_build_species_is_the_most_common_spelling():
    teams = [{"wins": 1, "losses": 0, "pokemon": [member("Floette-Eternal", ["Moonblast"], item="Floettite")]}] * 3
    teams += [{"wins": 0, "losses": 1, "pokemon": [member("Floette", ["Moonblast"], item="Floettite")]}]
    [build] = compute_builds(teams, showdown_data(), min_teams=1)
    assert (build["form"], build["species"], build["teams"]) == ("Floette-Mega", "Floette-Eternal", 4)


def test_tier_and_points_come_from_lookups():
    teams = [{"wins": 1, "losses": 0, "pokemon": [member("Heatran", ["Flare Blitz"], nature="Modest")]}]
    [build] = compute_builds(teams, showdown_data(), tier_of=lambda s: "A",
                             points_of=lambda form, nature: {"spa": 32} if nature == "Modest" else None, min_teams=1)
    assert build["tier_letter"] == "A" and build["points"] == {"spa": 32} and build["nature"] == "Modest"

"""Builds do Champions calculadas dos times de torneio (Limitless): uso, win rate, natureza e cobertura.

Build = (forma, item, habilidade, os 4 golpes sem ordem). Natureza e pontos ficam fora da chave para as builds não se
fragmentarem; a natureza mais comum vai junto, e os pontos vêm do spread mais usado no Smogon com aquela natureza
(o Limitless não publica pontos).
"""

from collections import Counter, defaultdict
from typing import Callable, Dict, List, Optional

from app.services.showdown_data import ShowdownData, to_id
from app.services.type_chart import effectiveness

# A aba Uso mostra as builds com 30+ times; a ficha mostra as 3 mais usadas de cada forma, e por isso o banco guarda
# todas com 5+ times (com 30, só 58 formas teriam alguma build).
MIN_TEAMS = 30
MIN_STORED = 5
TARGETS = 30
PARTNERS = 5
# Golpes de dano que não contam na cobertura: o Fake Out (e o Feint) servem para atrapalhar, não para causar dano.
UTILITY_MOVES = {"fakeout", "feint"}


def build_key(member: dict) -> tuple:
    return (member["form"], member["item"] or "", member["ability"] or "", tuple(sorted(member["moves"])))


def win_rate(wins: int, losses: int) -> Optional[float]:
    games = wins + losses
    return round(wins / games * 100, 2) if games else None


def coverage_targets(teams: List[dict], count: int = TARGETS) -> List[dict]:
    """Os `count` Pokémon (formas) mais presentes nos times, cada um com a habilidade mais comum."""
    presence: Counter = Counter()
    abilities: Dict[str, Counter] = defaultdict(Counter)
    for team in teams:
        for member in team["pokemon"]:
            presence[member["form"]] += 1
            abilities[member["form"]][member.get("effective_ability") or member["ability"] or ""] += 1
    return [{"form": form, "ability": abilities[form].most_common(1)[0][0]} for form, _ in presence.most_common(count)]


def damaging_moves(moves: List[str], data: ShowdownData) -> List[dict]:
    out = []
    for name in moves:
        move = data.move(name)
        if move and move.get("category") != "Status" and to_id(name) not in UTILITY_MOVES:
            out.append(move)
    return out


def coverage(moves: List[str], targets: List[dict], data: ShowdownData) -> dict:
    """Super efetivo: algum golpe de dano bate com mais de 1×. Resiste: todos os golpes de dano batem com menos de 1×
    (imunidade conta). Golpes de tipo variável (Weather Ball, Tera Blast) usam o tipo base."""
    attacks = damaging_moves(moves, data)
    hit, resist = [], []
    if attacks:
        for target in targets:
            types = data.types(target["form"])
            values = [effectiveness(move["type"], types, target["ability"]) for move in attacks]
            if max(values) > 1:
                hit.append(target["form"])
            elif max(values) < 1:
                resist.append(target["form"])
    return {"super_effective": hit, "resisted": resist}


def compute_builds(
    teams: List[dict],
    data: ShowdownData,
    tier_of: Callable[[str], Optional[str]] = lambda _species: None,
    points_of: Callable[[str, str], Optional[dict]] = lambda _form, _nature: None,
    min_teams: int = MIN_TEAMS,
) -> List[dict]:
    """As builds com pelo menos `min_teams` times, das mais usadas para as menos usadas."""
    by_build: Dict[tuple, List[tuple]] = defaultdict(list)
    by_form: Dict[str, List[dict]] = defaultdict(list)
    for team in teams:
        for member in team["pokemon"]:
            by_build[build_key(member)].append((team, member))
            by_form[member["form"]].append(team)
    targets = coverage_targets(teams)

    builds = []
    for (form, item, ability, moves), entries in by_build.items():
        if len(entries) < min_teams:
            continue
        form_teams = by_form[form]
        wins = sum(team["wins"] or 0 for team, _ in entries)
        losses = sum(team["losses"] or 0 for team, _ in entries)
        form_rate = win_rate(sum(t["wins"] or 0 for t in form_teams), sum(t["losses"] or 0 for t in form_teams))
        rate = win_rate(wins, losses)
        natures = Counter(member["nature"] for _, member in entries if member["nature"])
        nature, nature_count = natures.most_common(1)[0] if natures else (None, 0)
        partners = Counter(
            other["form"] for team, member in entries for other in team["pokemon"] if other["form"] != form
        )
        reach = coverage(list(moves), targets, data)
        # A mesma Mega pode vir de grafias diferentes da espécie ("Floette" e "Floette-Eternal" com a Floettite).
        species = Counter(member["species"] for _, member in entries).most_common(1)[0][0]
        builds.append({
            "species": species,
            "form": form,
            "types": data.types(form),
            "mega": entries[0][1]["mega"],
            "item": item or None,
            "ability": ability or None,
            "moves": list(moves),
            "teams": len(entries),
            "species_teams": len(form_teams),
            "share_of_species": round(len(entries) / len(form_teams) * 100, 2),
            "wins": wins,
            "losses": losses,
            "win_rate": rate,
            "win_delta": round(rate - form_rate, 2) if rate is not None and form_rate is not None else None,
            "nature": nature,
            "nature_share": round(nature_count / len(entries) * 100, 1) if nature else None,
            "points": points_of(form, nature) if nature else None,
            "partners": [{"pokemon": name, "teams": count} for name, count in partners.most_common(PARTNERS)],
            "super_effective": reach["super_effective"],
            "resisted": reach["resisted"],
            "targets": len(targets),
            "tier": tier_of(species),
        })
    return sorted(builds, key=lambda build: (-build["teams"], build["form"]))


SORTS = {
    "teams": lambda build: (-build["teams"], build["form"]),
    "win_rate": lambda build: (-(build["win_rate"] or 0), -build["teams"]),
    "coverage": lambda build: (-len(build["super_effective"]), len(build["resisted"]), -build["teams"]),
}


def filter_builds(builds: List[dict], tier: Optional[str] = None, move_type: Optional[str] = None,
                  query: Optional[str] = None, mega: bool = False, sort: str = "teams") -> List[dict]:
    """Filtros da aba Uso (só builds com 30+ times): tier, tipo da forma, busca em Pokémon, golpe ou item, só Megas;
    e a ordenação."""
    needle = to_id(query or "")

    def keep(build: dict) -> bool:
        if build["teams"] < MIN_TEAMS:
            return False
        if tier and build.get("tier") != tier:
            return False
        if move_type and move_type.lower() not in {kind.lower() for kind in build.get("types") or []}:
            return False
        if mega and not build["mega"]:
            return False
        if needle:
            haystack = [build["form"], build["species"], build.get("item") or "", *build["moves"]]
            return any(needle in to_id(text) for text in haystack)
        return True

    return sorted(filter(keep, builds), key=SORTS.get(sort, SORTS["teams"]))

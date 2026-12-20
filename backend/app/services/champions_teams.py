"""Cálculos dos times de torneio do Champions (Limitless): normalização, arquétipos, score, top times, pares e núcleos.

Tudo aqui é função pura sobre listas de dicionários; o job semanal (scrapers/limitless.py) lê e grava o banco.
"""

import math
from collections import Counter
from datetime import datetime, timedelta, timezone
from itertools import combinations
from typing import Dict, Iterable, List, Optional

from app.services.showdown_data import ShowdownData, to_id

WINDOW_DAYS = 28
MIN_PLAYERS = 16
TOP_SIZE = 200
PAIRS = 8
CORES = 6

# Regras dos arquétipos, em um lugar só. Um time é do arquétipo quando TODAS as condições de `all` valem; uma condição
# vale quando algum membro tem um dos golpes ou uma das habilidades dela. A habilidade é a efetiva: a de uma Mega é a
# da forma Mega (Charizard-Mega-Y conta como Drought). Um time pode ter vários arquétipos.
TRAP_MOVES = ["Mean Look", "Block", "Spider Web", "Anchor Shot", "Spirit Shackle", "Jaw Lock", "Thousand Waves"]
TRAP_ABILITIES = ["Shadow Tag", "Arena Trap", "Magnet Pull"]
ARCHETYPES: Dict[str, dict] = {
    "tailwind": {"label": "Tailwind", "all": [{"moves": ["Tailwind"]}]},
    "trick_room": {"label": "Trick Room", "all": [{"moves": ["Trick Room"]}]},
    "sun": {"label": "Sol", "all": [{"abilities": ["Drought"]}]},
    "rain": {"label": "Chuva", "all": [{"abilities": ["Drizzle"]}]},
    "sand": {"label": "Areia", "all": [{"abilities": ["Sand Stream"]}]},
    "snow": {"label": "Neve", "all": [{"abilities": ["Snow Warning"]}]},
    "perish_trap": {
        "label": "Perish Trap",
        "all": [{"moves": ["Perish Song"]}, {"moves": TRAP_MOVES, "abilities": TRAP_ABILITIES}],
    },
}

# Bônus de colocação do score: campeão, top 4, top 8 e o resto (inclusive sem colocação publicada).
PLACING_BONUS = ((1, 1.0), (4, 0.9), (8, 0.8))
OTHER_PLACING_BONUS = 0.6


def _canonical_ability(raw: Optional[str], entry: dict) -> Optional[str]:
    """A grafia do Showdown para a habilidade da lista ("intimidate" → "Intimidate"), se for da espécie."""
    wanted = to_id(raw or "")
    return next((name for name in entry.get("abilities", {}).values() if to_id(name) == wanted), raw)


def normalize_member(raw: dict, data: ShowdownData) -> Optional[dict]:
    """Membro da lista do Limitless → {species, form, item, ability, effective_ability, moves, mega, nature}.

    `species` é o Pokémon antes de megaevoluir, no nome do Showdown ("Raichu", "Indeedee-F"); `form` é a forma de
    batalha ("Raichu-Mega-Y" quando segura a Raichunite Y). O Limitless manda a espécie base com a Mega Stone, nunca a
    forma Mega. Golpes, habilidade e Mega Stone ficam na grafia do Showdown, para a mesma build não se dividir em duas
    por causa de maiúsculas ("floettite"). `effective_ability` é a habilidade em batalha: a da Mega, quando houver.
    """
    entry = data.species(raw.get("id") or "") or data.species(raw.get("name") or "")
    if not entry:
        return None
    item = raw.get("item") or None
    mega = data.mega_for(entry["name"], item) if item else None
    ability = _canonical_ability(raw.get("ability") or None, entry)
    moves = []
    for name in raw.get("attacks") or []:
        move = data.move(name) if name else None
        if name:
            moves.append(move["name"] if move else name)
    return {
        "species": entry["name"],
        "form": mega["name"] if mega else entry["name"],
        "item": mega["requiredItem"] if mega else item,
        "ability": ability,
        "effective_ability": (mega or {}).get("abilities", {}).get("0") or ability,
        "moves": moves,
        "mega": bool(mega),
        "nature": (raw.get("nature") or "").capitalize() or None,
    }


def archetypes_of(members: Iterable[dict], rules: Dict[str, dict] = ARCHETYPES) -> List[str]:
    members = list(members)
    moves = {to_id(move) for member in members for move in member.get("moves", [])}
    abilities = {to_id(member.get("effective_ability") or member.get("ability") or "") for member in members}

    def holds(condition: dict) -> bool:
        return any(to_id(move) in moves for move in condition.get("moves", [])) or any(
            to_id(ability) in abilities for ability in condition.get("abilities", [])
        )

    return [key for key, rule in rules.items() if all(holds(condition) for condition in rule["all"])]


def placing_bonus(placing: Optional[int]) -> float:
    if placing:
        for limit, bonus in PLACING_BONUS:
            if placing <= limit:
                return bonus
    return OTHER_PLACING_BONUS


def team_score(wins: int, losses: int, players: int, placing: Optional[int]) -> float:
    """Score = taxa de vitória (V / (V + D), empates fora) × log2(jogadores) × bônus de colocação
    (1º = 1,0; top 4 = 0,9; top 8 = 0,8; resto = 0,6)."""
    games = (wins or 0) + (losses or 0)
    if not games or players < 2:
        return 0.0
    return (wins / games) * math.log2(players) * placing_bonus(placing)


def in_window(date: str, now: datetime, days: int = WINDOW_DAYS) -> bool:
    when = datetime.fromisoformat(date.replace("Z", "+00:00"))
    if when.tzinfo is None:
        when = when.replace(tzinfo=timezone.utc)
    return when >= now - timedelta(days=days)


def window_teams(teams: List[dict], tournaments: Dict[str, dict], now: datetime) -> List[dict]:
    """Times do período (últimos 28 dias), com o torneio junto. Só entram torneios com 16+ jogadores."""
    out = []
    for team in teams:
        tournament = tournaments.get(team["tournament_id"])
        if tournament and tournament["players"] >= MIN_PLAYERS and in_window(tournament["date"], now):
            out.append({**team, "tournament": tournament})
    return out


def rank_top(teams: List[dict], size: int = TOP_SIZE) -> List[dict]:
    """Os `size` melhores por score (desempate: mais vitórias, depois o torneio maior)."""
    scored = [
        {**team, "score": team_score(team["wins"], team["losses"], team["tournament"]["players"], team["placing"])}
        for team in teams
    ]
    scored.sort(key=lambda team: (-team["score"], -(team["wins"] or 0), -team["tournament"]["players"]))
    return scored[:size]


def _species_sets(teams: List[dict]) -> List[set]:
    # Megas agrupadas pela espécie base: Raichu-Mega-Y conta como Raichu.
    return [{member["species"] for member in team["pokemon"]} for team in teams]


def combos(teams: List[dict], size: int, limit: int) -> List[dict]:
    """Os `limit` grupos de `size` Pokémon mais comuns: % de TODOS os times dados que têm o grupo inteiro."""
    counts: Counter = Counter()
    for species in _species_sets(teams):
        counts.update(combinations(sorted(species), size))
    total = len(teams) or 1
    return [
        {"pokemon": list(group), "teams": count, "percent": round(count / total * 100, 1)}
        for group, count in sorted(counts.items(), key=lambda item: (-item[1], item[0]))[:limit]
    ]


def highlights(top: List[dict]) -> dict:
    """Pokémon mais presente e Mega mais usada nos top times (% dos times com ela)."""
    total = len(top) or 1
    species = Counter(name for names in _species_sets(top) for name in names)
    megas = Counter(form for team in top for form in {m["form"] for m in team["pokemon"] if m["mega"]})
    pick = lambda counter: (  # noqa: E731
        {"pokemon": counter.most_common(1)[0][0], "percent": round(counter.most_common(1)[0][1] / total * 100, 1)}
        if counter else None
    )
    return {"top_pokemon": pick(species), "top_mega": pick(megas)}


def mega_stats(teams: List[dict]) -> List[dict]:
    """Cada Mega nos times do período, da mais usada para a menos: times com ela, % de todos os times, % dos times que
    levam o Pokémon em qualquer forma (`share`) e o win rate (V ÷ (V + D)) desses times. `species` é o Pokémon antes
    de megaevoluir, como nos membros ("Floette-Eternal")."""
    total = len(teams) or 1
    counts: Counter = Counter()
    wins: Counter = Counter()
    games: Counter = Counter()
    with_species: Counter = Counter()
    species: Dict[str, str] = {}
    for team in teams:
        with_species.update({m["species"] for m in team["pokemon"]})
        for member in {m["form"]: m for m in team["pokemon"] if m["mega"]}.values():
            form = member["form"]
            counts[form] += 1
            wins[form] += team["wins"] or 0
            games[form] += (team["wins"] or 0) + (team["losses"] or 0)
            species.setdefault(form, member["species"])
    return [
        {
            "form": form,
            "species": species[form],
            "teams": count,
            "percent": round(count / total * 100, 1),
            "share": round(count / with_species[species[form]] * 100, 1),
            "win_rate": round(wins[form] / games[form] * 100, 1) if games[form] else None,
        }
        for form, count in sorted(counts.items(), key=lambda item: (-item[1], item[0]))
    ]


def archetype_stats(top: List[dict], rules: Dict[str, dict] = ARCHETYPES) -> List[dict]:
    """Por arquétipo: % dos top times, número de times e o time de exemplo (o de melhor score). A soma passa de 100%."""
    total = len(top) or 1
    stats = []
    for key, rule in rules.items():
        holders = [team for team in top if key in team["archetypes"]]
        if not holders:
            continue
        best = holders[0]  # `top` já vem do melhor para o pior score
        stats.append({
            "key": key,
            "label": rule["label"],
            "teams": len(holders),
            "percent": round(len(holders) / total * 100, 1),
            "example": {"tournament_id": best["tournament_id"], "player_id": best["player_id"]},
        })
    return sorted(stats, key=lambda stat: -stat["teams"])


def summarize(teams: List[dict], tournaments: Dict[str, dict], now: datetime) -> dict:
    """Resumo da aba Times: top times (ordem e score), arquétipos, pares, núcleos, destaques e o uso de cada Mega."""
    period = window_teams(teams, tournaments, now)
    top = rank_top(period)
    return {
        "top": [
            {"tournament_id": t["tournament_id"], "player_id": t["player_id"], "score": round(t["score"], 4)}
            for t in top
        ],
        "archetypes": archetype_stats(top),
        "pairs": combos(period, 2, PAIRS),
        "cores": combos(period, 3, CORES),
        "highlights": highlights(top),
        "megas": mega_stats(period),
        "teams": len(period),
        "top_size": len(top),
        "tournaments": len({team["tournament_id"] for team in period}),
    }


def filter_teams(teams: List[dict], archetype: Optional[str] = None, pokemon: Optional[str] = None) -> List[dict]:
    """Os times com o arquétipo e com o Pokémon. O nome vale em parte e pela espécie ou pela forma: "rilla" acha a
    Rillaboom e "Charizard" acha as Megas."""
    wanted = to_id(pokemon or "")

    def keep(team: dict) -> bool:
        if archetype and archetype not in team.get("archetypes", []):
            return False
        if wanted:
            return any(wanted in to_id(m["species"]) or wanted in to_id(m["form"]) for m in team["pokemon"])
        return True

    return [team for team in teams if keep(team)]

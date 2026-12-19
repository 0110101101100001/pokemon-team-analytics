"""Contas do Pokémon Champions: nível 50, IV 31 e pontos de atributo (0 a 32, 66 no total) no lugar dos EVs.

Os spreads do chaos do Smogon para os formatos do Champions já vêm em pontos ("Adamant:32/32/0/0/2/0").
"""

import math
import re
from typing import Any, Dict, List, Optional

STATS = ("hp", "atk", "def", "spa", "spd", "spe")
_SPREAD = re.compile(r"^([A-Za-z]+):(\d+(?:/\d+){5})$")
_PLACEHOLDER = re.compile(r"^(other|nothing)$", re.IGNORECASE)
_SPEED_UP = {"timid", "hasty", "jolly", "naive"}
_SPEED_DOWN = {"brave", "relaxed", "quiet", "sassy"}


def parse_spread(key: str) -> Optional[Dict[str, Any]]:
    match = _SPREAD.match(key)
    if not match:
        return None
    return {"nature": match[1], "points": dict(zip(STATS, map(int, match[2].split("/"))))}


def speed_stat(base: int, points: int = 0, multiplier: float = 1.0) -> int:
    """Com os pontos convertidos em EVs (8 × pontos − 4), a fórmula dos jogos no nível 50 fica base + pontos + 20."""
    return math.floor((base + points + 20) * multiplier)


def speed_tiers(base: int) -> Dict[str, int]:
    positive = speed_stat(base, 32, 1.1)
    return {
        "base": base,
        "neutral": speed_stat(base, 32),
        "positive": positive,
        "scarf": math.floor(positive * 1.5),
        "tailwind": positive * 2,
        "trick_room": speed_stat(base, 0, 0.9),
    }


def _nature_speed(nature: str) -> float:
    nature = nature.lower()
    return 1.1 if nature in _SPEED_UP else 0.9 if nature in _SPEED_DOWN else 1.0


def meta_speeds(base: int, spreads: Dict[str, float]) -> List[Dict[str, float]]:
    """Velocidades que os spreads do meta dão ao Pokémon, da mais comum à menos comum."""
    totals: Dict[int, float] = {}
    for key, percent in (spreads or {}).items():
        spread = parse_spread(key)
        if spread:
            speed = speed_stat(base, spread["points"]["spe"], _nature_speed(spread["nature"]))
            totals[speed] = totals.get(speed, 0.0) + percent
    return [{"speed": speed, "percent": round(percent, 3)}
            for speed, percent in sorted(totals.items(), key=lambda item: -item[1])]


def top_shares(record: Optional[Dict[str, float]], limit: int) -> List[Dict[str, Any]]:
    entries = [(name, percent) for name, percent in (record or {}).items() if not _PLACEHOLDER.match(name)]
    return [{"name": name, "percent": percent} for name, percent in sorted(entries, key=lambda item: -item[1])[:limit]]


def nature_shares(spreads: Optional[Dict[str, float]], limit: int) -> List[Dict[str, Any]]:
    totals: Dict[str, float] = {}
    for key, percent in (spreads or {}).items():
        spread = parse_spread(key)
        if spread:
            totals[spread["nature"]] = totals.get(spread["nature"], 0.0) + percent
    return top_shares(totals, limit)


def spread_shares(spreads: Optional[Dict[str, float]], limit: int) -> List[Dict[str, Any]]:
    parsed = [{**spread, "percent": percent}
              for key, percent in (spreads or {}).items() if (spread := parse_spread(key))]
    return sorted(parsed, key=lambda item: -item["percent"])[:limit]

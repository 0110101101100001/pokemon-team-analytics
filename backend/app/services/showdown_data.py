"""Dados do Pokémon Showdown usados nos cálculos dos times: espécies (tipos, habilidades, Megas) e golpes.

Fonte: play.pokemonshowdown.com/data/pokedex.json e moves.json, baixados uma vez por execução do job semanal.
"""

import re
from dataclasses import dataclass, field
from typing import Dict, List, Optional

import requests

POKEDEX_URL = "https://play.pokemonshowdown.com/data/pokedex.json"
MOVES_URL = "https://play.pokemonshowdown.com/data/moves.json"
TIMEOUT_S = 60


def to_id(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", (name or "").lower())


@dataclass
class ShowdownData:
    pokedex: Dict[str, dict]
    moves: Dict[str, dict]
    mega_by_stone: Dict[str, dict] = field(default_factory=dict)

    def __post_init__(self):
        # Mega Stone → espécie Mega (requiredItem da forma Mega). A Mega Stone é única por Mega.
        for entry in self.pokedex.values():
            if entry.get("requiredItem") and str(entry.get("forme", "")).startswith("Mega"):
                self.mega_by_stone[to_id(entry["requiredItem"])] = entry

    def species(self, name_or_id: str) -> Optional[dict]:
        return self.pokedex.get(to_id(name_or_id))

    def mega_for(self, base_name: str, item: str) -> Optional[dict]:
        """A Mega que o Pokémon vira segurando `item`, se a pedra for dele."""
        mega = self.mega_by_stone.get(to_id(item))
        base = self.species(base_name)
        if not mega or not base:
            return None
        return mega if to_id(mega.get("baseSpecies", "")) == to_id(base.get("baseSpecies") or base["name"]) else None

    def move(self, name: str) -> Optional[dict]:
        return self.moves.get(to_id(name))

    def types(self, name: str) -> List[str]:
        return (self.species(name) or {}).get("types", [])


def load_showdown_data(session: Optional[requests.Session] = None) -> ShowdownData:
    from app.scrapers.update_champions import USER_AGENT

    session = session or requests.Session()
    session.headers["User-Agent"] = USER_AGENT
    pokedex = session.get(POKEDEX_URL, timeout=TIMEOUT_S)
    moves = session.get(MOVES_URL, timeout=TIMEOUT_S)
    pokedex.raise_for_status()
    moves.raise_for_status()
    return ShowdownData(pokedex=pokedex.json(), moves=moves.json())

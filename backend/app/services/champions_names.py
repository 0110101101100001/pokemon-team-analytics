"""Nomes do Pokémon Champions no formato do Smogon/Showdown.

O Smogon conta cada Mega como um Pokémon à parte (Froslass-Mega, Charizard-Mega-Y). Para cruzar com a PokéAPI e com
o roster, o nome vira a espécie base mais a marca de Mega.
"""

import re
from typing import NamedTuple, Optional

_MEGA = re.compile(r"^(?P<base>.+?)-Mega(?:-(?P<variant>[A-Z]))?$")


class SpeciesName(NamedTuple):
    base: str
    mega: bool
    mega_variant: Optional[str]


def split_mega(name: str) -> SpeciesName:
    """'Charizard-Mega-Y' → ('Charizard', True, 'Y'); 'Ninetales-Alola' → ('Ninetales-Alola', False, None)."""
    match = _MEGA.match(name)
    if not match:
        return SpeciesName(name, False, None)
    return SpeciesName(match["base"], True, match["variant"])

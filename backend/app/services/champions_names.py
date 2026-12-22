"""Nomes de Pokémon e de formatos do Champions, como a Smogon e o Showdown escrevem.

A Smogon conta cada Mega como um Pokémon à parte (Froslass-Mega, Charizard-Mega-Y). Para cruzar com a PokéAPI e com
o roster, o nome vira a espécie base mais a marca de Mega.
"""

import re
from typing import NamedTuple, Optional

_MEGA = re.compile(r"^(?P<base>.+?)-Mega(?:-(?P<variant>[A-Z]))?$")
# gen9championsvgc2026regmc, gen9championsbssregmc. Sem sufixo: o "bo3" fica de fora.
_FORMAT_ID = re.compile(r"^gen9champions(?:vgc(?P<year>\d{4})|bss)reg(?P<reg>[a-z]{2})$")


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


def describe_format(format_id: str) -> Optional[dict]:
    """Linha de champions_formats para um ID do Showdown, ou None se não for VGC/BSS."""
    match = _FORMAT_ID.match(format_id)
    if not match:
        return None
    regulation = f"{match['reg'][0].upper()}-{match['reg'][1].upper()}"
    if match["year"]:
        return {"id": format_id, "label": f"VGC {match['year']} Reg {regulation}", "regulation": regulation,
                "mode": "doubles"}
    return {"id": format_id, "label": f"BSS Reg {regulation}", "regulation": regulation, "mode": "singles"}

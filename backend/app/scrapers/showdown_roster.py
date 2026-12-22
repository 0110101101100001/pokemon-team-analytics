"""Roster legal de cada formato do Pokémon Champions, segundo o Pokémon Showdown → champions_roster.

Legal = espécie disponível no mod champions (formats-data.ts sem isNonstandard e fora de "Illegal"), menos a banlist
do formato (config/formats.ts) e, com Flat Rules, menos os Míticos e os Lendários restritos. Uma Mega legal (forma e
Mega Stone fora da banlist) entra com o próprio nome, como o Smogon a conta (Floette-Mega), e marca mega_capable na
forma de onde sai (Floette-Eternal).
"""

import logging
import re
import sys
import time
from typing import Dict, List, Optional, Set

import requests

from app.scrapers.update_champions import REQUEST_TIMEOUT_S, USER_AGENT, SyncError, describe_format, supabase
from app.services.champions_repository import FORMATS_TABLE, ROSTER_TABLE, to_id

logger = logging.getLogger(__name__)

RAW = "https://raw.githubusercontent.com/smogon/pokemon-showdown/master"
SOURCES = {
    "formats_data": f"{RAW}/data/mods/champions/formats-data.ts",
    "pokedex": f"{RAW}/data/pokedex.ts",
    "formats": f"{RAW}/config/formats.ts",
}
# Um formato do jogo tem bem mais que isso; menos indica que o arquivo do Showdown mudou de forma.
MIN_ROSTER = 50
FLAT_RULES_BANNED_TAGS = {"Mythical", "Restricted Legendary"}

_ENTRY = re.compile(r"^\t(?P<id>[a-z0-9]+): \{\n(?P<body>.*?)^\t\},?$", re.MULTILINE | re.DOTALL)
_FIELD = re.compile(r'^\t\t(?P<key>\w+): "(?P<value>[^"]*)",?$', re.MULTILINE)
_TAGS = re.compile(r"^\t\ttags: \[(?P<tags>[^\]]*)\]", re.MULTILINE)
_FORMAT = re.compile(r'\{\s*name: "(?P<name>[^"]+)",(?P<body>.*?)\n\t\},', re.DOTALL)
_LIST = re.compile(r"(?P<key>ruleset|banlist): \[(?P<items>.*?)\]", re.DOTALL)
_STRING = re.compile(r"'((?:[^'\\]|\\.)*)'|\"([^\"]*)\"")
_UNICODE_ESCAPE = re.compile(r"\\u([0-9a-fA-F]{4})")


def _text(value: str) -> str:
    """Escapes do TypeScript (Sirfetch\\u2019d) → texto, com o apóstrofo reto que o Smogon usa."""
    return _UNICODE_ESCAPE.sub(lambda match: chr(int(match[1], 16)), value).replace("\u2019", "'")


def parse_entries(source: str) -> Dict[str, dict]:
    """Objeto de dados do Showdown (pokedex.ts, formats-data.ts) → {id: {campo: valor, tags: [...]}}."""
    entries = {}
    for match in _ENTRY.finditer(source):
        body = match["body"]
        fields = {field["key"]: _text(field["value"]) for field in _FIELD.finditer(body)}
        tags = _TAGS.search(body)
        fields["tags"] = [tag[0] or tag[1] for tag in _STRING.findall(tags["tags"])] if tags else []
        # String: a forma de onde a forma de batalha sai; True quando o Showdown lista várias.
        fields.setdefault("battleOnly", "battleOnly:" in body)
        entries[match["id"]] = fields
    return entries


def parse_format_rules(source: str) -> Dict[str, dict]:
    """config/formats.ts → {id do formato: {ruleset: [...], banlist: [...]}}."""
    rules = {}
    for match in _FORMAT.finditer(source):
        lists = {key: [] for key in ("ruleset", "banlist")}
        for found in _LIST.finditer(match["body"]):
            lists[found["key"]] = [a or b for a, b in _STRING.findall(found["items"])]
        rules[to_id(match["name"])] = lists
    return rules


def is_retired(format_id: str, rules: Dict[str, dict]) -> bool:
    """True se o Showdown já tem uma regulation mais nova no mesmo modo: a antiga acaba saindo de config/formats.ts."""
    fmt = describe_format(format_id)
    listed = filter(None, map(describe_format, rules))
    return any(other["mode"] == fmt["mode"] and other["regulation"] > fmt["regulation"] for other in listed)


def build_roster(format_id: str, formats_data: Dict[str, dict], pokedex: Dict[str, dict], rules: dict) -> List[dict]:
    """Linhas de champions_roster de um formato. SyncError se o resultado não fizer sentido."""
    banned: Set[str] = {to_id(name) for name in rules.get("banlist", [])}
    flat = "Flat Rules" in rules.get("ruleset", [])

    def legal(species_id: str) -> bool:
        species = pokedex.get(species_id)
        # Forma sem linha própria no formats-data (Meowstic-F) segue a espécie base, como no Showdown.
        base_id = to_id(species.get("baseSpecies", "")) if species else ""
        data = formats_data.get(species_id) or formats_data.get(base_id)
        if not data or not species or data.get("isNonstandard") or data.get("tier") == "Illegal":
            return False
        if species_id in banned:
            return False
        return not (flat and FLAT_RULES_BANNED_TAGS & set(species["tags"]))

    roster: Dict[str, bool] = {}
    megas: List[dict] = []
    for species_id, species in pokedex.items():
        if not legal(species_id):
            continue
        if "Mega" in species.get("forme", ""):
            megas.append(species)
        elif not species["battleOnly"]:
            roster.setdefault(species["name"], False)
    for mega in megas:
        origin = mega["battleOnly"] if isinstance(mega["battleOnly"], str) else mega.get("baseSpecies")
        if origin in roster and to_id(mega.get("requiredItem", "")) not in banned:
            roster[origin] = True
            roster[mega["name"]] = True

    if len(roster) < MIN_ROSTER:
        raise SyncError(f"{format_id}: roster com {len(roster)} espécies; o formato do Showdown mudou?")
    return [{"format_id": format_id, "pokemon": name, "mega_capable": mega} for name, mega in sorted(roster.items())]


def _get(session: requests.Session, url: str) -> str:
    for attempt in range(3):
        try:
            response = session.get(url, timeout=REQUEST_TIMEOUT_S)
            if response.status_code == 200:
                return response.text
            if response.status_code < 500:
                raise SyncError(f"{url} respondeu HTTP {response.status_code}")
        except requests.RequestException as error:
            if attempt == 2:
                raise SyncError(f"{url}: {error}") from error
        time.sleep(2 ** (attempt + 1))
    raise SyncError(f"{url} falhou depois de 3 tentativas")


def run_sync(session: Optional[requests.Session] = None) -> Dict[str, int]:
    """Roster dos formatos de champions_formats. O de uma regulation encerrada não muda mais: fica o já gravado. Nada é
    gravado se algum formato não validar."""
    session = session or requests.Session()
    session.headers["User-Agent"] = USER_AGENT
    texts = {key: _get(session, url) for key, url in SOURCES.items()}
    formats_data, pokedex = parse_entries(texts["formats_data"]), parse_entries(texts["pokedex"])
    rules = parse_format_rules(texts["formats"])

    format_ids = [row["id"] for row in supabase.table(FORMATS_TABLE).select("id").execute().data or []]
    if not format_ids:
        raise SyncError("champions_formats está vazia: rode update_champions antes.")
    missing = [format_id for format_id in format_ids if format_id not in rules]
    unexpected = [format_id for format_id in missing if not is_retired(format_id, rules)]
    if unexpected:
        raise SyncError(f"Formatos sem regra no Showdown: {', '.join(unexpected)}")
    if missing:
        logger.info("Regulations encerradas, com o roster já gravado: %s", ", ".join(missing))
    rosters = {
        format_id: build_roster(format_id, formats_data, pokedex, rules[format_id])
        for format_id in format_ids if format_id in rules
    }

    for format_id, rows in rosters.items():
        supabase.table(ROSTER_TABLE).upsert(rows, on_conflict="format_id,pokemon").execute()
        names = [row["pokemon"] for row in rows]
        supabase.table(ROSTER_TABLE).delete().eq("format_id", format_id).not_.in_("pokemon", names).execute()
        logger.info("Roster %s: %d espécies", format_id, len(rows))
    return {format_id: len(rows) for format_id, rows in rosters.items()}


if __name__ == "__main__":
    # Uso: python -m app.scrapers.showdown_roster
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    try:
        run_sync()
    except SyncError as error:
        logger.error("Roster do Champions falhou: %s", error)
        sys.exit(1)

"""Parser da página em Markdown de um formato no Pikalytics (/ai/pokedex/<formato>).

Só o que o Smogon não tem: os times recentes de torneio e o win rate. Cada tabela tem o cabeçalho conferido antes de
ler as linhas; uma página fora do esperado levanta PikalyticsFormatError e nada é gravado.
"""

import re
from typing import Dict, List, Optional

TEAMS_SECTION = "Recent Top Teams"
TEAMS_HEADER = ["Rank", "Author", "Record", "Tournament", "Pokemon"]
USAGE_SECTION = "Best 50 Pokemon by Usage"
USAGE_HEADER = ["Rank", "Pokemon", "Usage %", "Win Rate", "Record", "Web Page", "AI Data"]

_UPDATED = re.compile(r"\*\*Data Updated\*\*: (\d{4}-\d{2}-\d{2})")
_FORMAT_CODE = re.compile(r"\*\*Format Code\*\*: `([a-z0-9]+)`")
_RECORD = re.compile(r"^(\d+)-(\d+)(?:-(\d+))?$")
_PERCENT = re.compile(r"^(\d+(?:\.\d+)?)%$")


class PikalyticsFormatError(ValueError):
    """A página não tem a forma esperada (seção, cabeçalho ou valor)."""


def _cells(line: str) -> List[str]:
    return [cell.strip() for cell in line.strip().strip("|").split("|")]


def _table(markdown: str, section: str, header: List[str]) -> List[List[str]]:
    """Linhas da primeira tabela da seção, depois de conferir o cabeçalho."""
    match = re.search(rf"^## {re.escape(section)}\s*$(?P<body>.*?)(?=^## |\Z)", markdown, re.MULTILINE | re.DOTALL)
    if not match:
        raise PikalyticsFormatError(f"Seção '{section}' não encontrada.")
    lines = [line for line in match["body"].splitlines() if line.startswith("|")]
    if len(lines) < 2 or _cells(lines[0]) != header:
        raise PikalyticsFormatError(f"Cabeçalho inesperado em '{section}': {lines[:1]}")
    rows = [_cells(line) for line in lines[2:]]
    if any(len(row) != len(header) for row in rows):
        raise PikalyticsFormatError(f"Linha com colunas a mais ou a menos em '{section}'.")
    return rows


def parse_updated(markdown: str) -> str:
    match = _UPDATED.search(markdown)
    if not match:
        raise PikalyticsFormatError("Data de atualização não encontrada.")
    return match[1]


def parse_format_code(markdown: str) -> Optional[str]:
    match = _FORMAT_CODE.search(markdown)
    return match[1] if match else None


def parse_teams(markdown: str) -> List[Dict]:
    """Times recentes: {player, record, event, pokemon: [{name}]}. A ordem da página não é a colocação no torneio."""
    teams = []
    for _rank, author, record, tournament, pokemon in _table(markdown, TEAMS_SECTION, TEAMS_HEADER):
        names = [name.strip() for name in pokemon.split(",") if name.strip()]
        if not 1 <= len(names) <= 6 or not tournament or not _RECORD.match(record):
            raise PikalyticsFormatError(f"Time inválido: {author} / {tournament} / {pokemon}")
        teams.append({"player": author or None, "record": record, "event": tournament,
                      "pokemon": [{"name": name} for name in names]})
    return teams


def parse_win_rates(markdown: str) -> List[Dict]:
    """Win rate dos mais usados: {pokemon, win_rate (0–100), wins, losses}."""
    rates = []
    for _rank, pokemon, _usage, win_rate, record, _web, _ai in _table(markdown, USAGE_SECTION, USAGE_HEADER):
        name = pokemon.strip("*").strip()
        percent, wins_losses = _PERCENT.match(win_rate), _RECORD.match(record)
        if not name or not percent or not wins_losses or not 0 <= float(percent[1]) <= 100:
            raise PikalyticsFormatError(f"Win rate inválido: {pokemon} / {win_rate} / {record}")
        rates.append({"pokemon": name, "win_rate": float(percent[1]),
                      "wins": int(wins_losses[1]), "losses": int(wins_losses[2])})
    return rates

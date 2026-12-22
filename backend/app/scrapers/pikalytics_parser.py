"""Parser da página em Markdown de um formato no Pikalytics (/ai/pokedex/<formato>).

Só o que o Smogon não tem: o win rate e o tier list semanal (times e builds vêm do Limitless). Cada tabela tem o
cabeçalho conferido antes de ler as linhas; uma página fora do esperado levanta PikalyticsFormatError e nada é gravado.
"""

import re
from typing import Dict, List, Optional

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


# Tier list (/ai/tier-list): uma tabela por letra, todas com o mesmo cabeçalho.
TIER_LETTERS = ("S", "A", "B", "C", "D")
TIER_HEADER = ["Rank", "Pokemon", "Usage", "Bring Rate", "Win Rate When Brought"]
_WEEK = re.compile(r"^\| Data window \| (.+?) \|$", re.MULTILINE)
_UPDATED_ROW = re.compile(r"^\| (?:\*\*)?Data Updated(?:\*\*)? \| (\d{4}-\d{2}-\d{2}) \|$", re.MULTILINE)
_LINK_TEXT = re.compile(r"^\[(.+?)\]\(")
# Linha da tabela completa da página /tier-list: os números vêm nos atributos data-* de cada <tr>.
_TIER_ROW = re.compile(r"<tr[^>]*\sdata-name=\"([^\"]+)\"[^>]*>")
_ATTR = re.compile(r"data-([a-z]+)=\"([^\"]*)\"")


def _percent(value: str, context: str) -> float:
    match = _PERCENT.match(value.strip())
    if not match or not 0 <= float(match[1]) <= 100:
        raise PikalyticsFormatError(f"Percentual inválido em {context}: {value!r}")
    return float(match[1])


def parse_tier_list(markdown: str) -> Dict:
    """{updated, week_label, rows}: uma linha por rank, com tier_letter, usage_percent, brought_percent e win_rate."""
    updated = _UPDATED_ROW.search(markdown)
    if not updated:
        raise PikalyticsFormatError("Data de atualização do tier list não encontrada.")
    week = _WEEK.search(markdown)
    rows = []
    for letter in TIER_LETTERS:
        for rank, pokemon, usage, bring, win in _table(markdown, f"{letter} Tier", TIER_HEADER):
            if not rank.isdigit() or not _LINK_TEXT.match(pokemon):
                raise PikalyticsFormatError(f"Linha inválida no tier {letter}: {rank} / {pokemon}")
            rows.append({"rank": int(rank), "tier_letter": letter, "usage_percent": _percent(usage, pokemon),
                         "brought_percent": _percent(bring, pokemon), "win_rate": _percent(win, pokemon)})
    ranks = [row["rank"] for row in rows]
    if not rows or ranks != list(range(1, len(rows) + 1)):
        raise PikalyticsFormatError("Os ranks do tier list não são contínuos a partir de 1.")
    return {"updated": updated[1], "week_label": week[1] if week else None, "rows": rows}


def parse_tier_table(html: str) -> Dict[int, Dict]:
    """Tabela "All ranked Pokemon" da página /tier-list: {rank: {pokemon, usage_percent, lead_percent}}."""
    table = {}
    for match in _TIER_ROW.finditer(html):
        attrs = dict(_ATTR.findall(match[0]))
        try:
            rank, usage, lead = int(attrs["rank"]), float(attrs["usage"]), float(attrs["lead"])
        except (KeyError, ValueError) as error:
            raise PikalyticsFormatError(f"Linha da tabela do tier list sem rank, uso ou lead: {attrs}") from error
        if not 0 <= lead <= 100:
            raise PikalyticsFormatError(f"Lead inválido para {attrs['name']}: {lead}")
        table[rank] = {"pokemon": attrs["name"], "usage_percent": usage, "lead_percent": lead}
    if not table:
        raise PikalyticsFormatError("Tabela completa do tier list não encontrada.")
    return table


def merge_tier_list(tier_list: Dict, table: Dict[int, Dict]) -> List[Dict]:
    """Junta o Markdown (letra, uso, brought, win) à tabela do HTML (nome do Showdown, lead) pelo rank. O uso dos dois
    lados precisa bater: se não bater, as duas fontes não são do mesmo snapshot."""
    if len(table) != len(tier_list["rows"]):
        raise PikalyticsFormatError(f"O tier list tem {len(tier_list['rows'])} Pokémon e a tabela tem {len(table)}.")
    merged = []
    for row in tier_list["rows"]:
        extra = table.get(row["rank"])
        if not extra or abs(extra["usage_percent"] - row["usage_percent"]) > 0.11:
            raise PikalyticsFormatError(f"Rank {row['rank']} não bate entre o Markdown e a tabela do tier list.")
        merged.append({**row, "pokemon": extra["pokemon"], "lead_percent": extra["lead_percent"]})
    return merged

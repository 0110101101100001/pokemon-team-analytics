import logging
import re
from typing import Dict, List, Optional

from app.core.config import SMOGON_STATS_TABLE
from app.core.supabase import get_supabase
from app.scrapers.common import HttpClient, SyncError, month_argument, resolve_month, run_cli, write_rows

logger = logging.getLogger(__name__)

STATS_URL = "https://www.smogon.com/stats/{month}"

SECTIONS = ["Abilities", "Items", "Spreads", "Moves", "Tera Types", "Teammates", "Checks and Counters"]
# Metadados que sempre vêm logo após o nome do Pokémon: campo e conversão de cada um.
METADATA = {
    "Raw count": ("raw_count", int),
    "Avg. weight": ("avg_weight", float),
    "Viability Ceiling": ("viability_ceiling", int),
}
METADATA_KEYS = tuple(f"{label}:" for label in METADATA)
# Seções no formato "<nome> <pct>%". Spreads aceita natures com '/', ex.: Jolly:0/252/4/0/0/252.
PERCENT_SECTIONS = {
    "Abilities": "abilities",
    "Items": "items",
    "Moves": "moves",
    "Tera Types": "tera_types",
    "Teammates": "teammates",
    "Spreads": "spreads",
}

# Tiers da Geração 9 processados por padrão (os mesmos do seletor competitivo do frontend).
DEFAULT_TIERS_GEN9: List[str] = [
    "gen9ou",
    "gen9ubers",
    "gen9uu",
    "gen9ru",
    "gen9nu",
    "gen9pu",
    "gen9lc",
    "gen9doublesou",
]


def _is_border(line: str) -> bool:
    """True se a linha for um separador visual vazio (+---...) ou branco."""
    s = line.strip()
    if not s:
        return True
    return all(ch in "-+ " for ch in s)


def _new_poke(name: str) -> dict:
    return {
        "name": name,
        "raw_count": 0,
        "avg_weight": 0.0,
        "viability_ceiling": 0,
        "abilities": {},
        "items": {},
        "spreads": {},
        "moves": {},
        "tera_types": {},
        "teammates": {},
        "checks_and_counters": [],
    }


def parse_moveset_stats(file_content: str) -> list:
    """Parse do arquivo de moveset do Smogon (.txt).

    Estratégia: varre linha a linha (sem fazer split pelo separador de borda,
    que aparece entre *todas* as subseções). Um novo bloco de Pokémon é aberto
    sempre que detectamos o padrão:  <nome>  seguido (ignorando bordas) de  <Raw count:>.
    Isso garante que apenas o nome oficial do Pokémon entre em pokemon_name e que
    itens/habilidades/movimentos/spreads/counters fiquem agrupados no mesmo dicionário.
    """
    lines = []
    for raw in file_content.splitlines():
        s = raw.strip("|").strip()
        if not _is_border(s):
            lines.append(s)

    parsed_data = []
    current = None
    current_section = None
    i = 0
    n = len(lines)

    while i < n:
        line = lines[i]

        j = i + 1
        while j < n and _is_border(lines[j]):
            j += 1
        next_is_metadata = j < n and lines[j].startswith(METADATA_KEYS)

        # Detecção do nome do Pokémon: linha simples (não metadado, não título de seção)
        # cujo próximo conteúdo significativo é metadado.
        is_pokemon_name = (
            not line.startswith(METADATA_KEYS)
            and line not in SECTIONS
            and next_is_metadata
        )

        if is_pokemon_name:
            if current is not None and current["name"]:
                parsed_data.append(current)
            current = _new_poke(line)
            current_section = None
            i += 1
            continue

        if current is None:
            i += 1
            continue

        if line.startswith(METADATA_KEYS):
            label, value = line.split(":", 1)
            field, cast = METADATA[label]
            try:
                current[field] = cast(value.strip())
            except ValueError:
                pass  # Valor malformado mantém o padrão de _new_poke.
            i += 1
            continue

        if line in SECTIONS:
            current_section = line
            i += 1
            continue

        if current_section in PERCENT_SECTIONS:
            match = re.match(r"(.+?)\s+([\d\.]+)%", line)
            if match:
                key, pct = match.groups()
                current[PERCENT_SECTIONS[current_section]][key.strip()] = float(pct)
            i += 1
            continue

        # Cada counter vem seguido de uma linha "(x% KOed / y% switched out)".
        if current_section == "Checks and Counters":
            counter_match = re.match(r"(.+?)\s+([\d\.]+)\s+\(([\d\.]+)[±]([\d\.]+)\)", line)
            if counter_match:
                c_name, score, _mean, _err = counter_match.groups()
                ko_pct, switch_pct = 0.0, 0.0
                k = i + 1
                while k < n and _is_border(lines[k]):
                    k += 1
                if k < n:
                    sub_match = re.search(
                        r"\(([\d\.]+)%\s+KOed\s+/\s+([\d\.]+)%\s+switched out\)", lines[k]
                    )
                    if sub_match:
                        ko_pct, switch_pct = map(float, sub_match.groups())
                        i = k  # consome a próxima linha
                current["checks_and_counters"].append({
                    "pokemon": c_name.strip(),
                    "score": float(score),
                    "ko_pct": ko_pct,
                    "switch_pct": switch_pct,
                })
            i += 1
            continue

        i += 1

    if current is not None and current["name"]:
        parsed_data.append(current)

    return parsed_data


def parse_general_stats(file_content: str) -> dict:
    general_data = {}
    lines = file_content.splitlines()
    for line in lines:
        if "|" in line:
            parts = [p.strip() for p in line.split("|") if p.strip()]
            if len(parts) >= 4 and parts[0].isdigit():
                try:
                    rank = int(parts[0])
                    name = parts[1]
                    usage_pct = float(parts[2].replace('%', ''))
                    raw_count = int(parts[3])
                    general_data[name] = {
                        "rank": rank,
                        "usage_percentage": usage_pct,
                        "raw_count_general": raw_count,
                    }
                except ValueError:
                    continue
    return general_data


def run_sync(month: Optional[str] = None, tiers: Optional[List[str]] = None,
             client: Optional[HttpClient] = None) -> Dict[str, int]:
    """Troca as linhas do mês em cada tier. Devolve quantos Pokémon foram gravados por tier; SyncError se algum tier
    falhou, depois de tentar os outros."""
    month = resolve_month(month)
    sb, client = get_supabase(), client or HttpClient()
    base = STATS_URL.format(month=month)

    written, errors = {}, []
    for tier in tiers or DEFAULT_TIERS_GEN9:
        try:
            moveset = parse_moveset_stats(client.get(f"{base}/moveset/{tier}-0.txt").text)
        except SyncError as error:
            logger.error("Smogon %s: %s", tier, error)
            errors.append(f"{tier}: {error}")
            continue
        try:
            general = parse_general_stats(client.get(f"{base}/{tier}-0.txt").text)
        except SyncError as error:
            logger.warning("Smogon %s: %s; usage_percent fica vazio.", tier, error)
            general = {}

        # Apaga o tier/mês antes do upsert para não sobrar Pokémon que saiu do arquivo da Smogon.
        sb.table(SMOGON_STATS_TABLE).delete().eq("tier", tier).eq("date_month", f"{month}-01").execute()
        rows = [
            {
                "name": poke["name"],
                "tier": tier,
                "date_month": f"{month}-01",
                "raw_count": poke["raw_count"],
                "usage_percent": general.get(poke["name"], {}).get("usage_percentage"),
                "abilities": poke["abilities"],
                "items": poke["items"],
                "spreads": poke["spreads"],
                "moves": poke["moves"],
                "tera_types": poke["tera_types"],
                "teammates": poke["teammates"],
                "checks_and_counters": poke["checks_and_counters"],
            }
            for poke in moveset
        ]
        write_rows(sb, SMOGON_STATS_TABLE, rows, on_conflict="name,tier,date_month")
        written[tier] = len(rows)
        logger.info("Smogon %s: %d Pokémon gravados", tier, len(rows))

    if errors:
        raise SyncError("; ".join(errors))
    return written


if __name__ == "__main__":
    # Uso: python -m app.scrapers.update_smogon [AAAA-MM]
    run_cli("Sincronização da Smogon", lambda: run_sync(month_argument()))

import datetime
import logging
import os
import re
import sys
from pathlib import Path
from typing import List, Optional

import requests
from dotenv import load_dotenv
from supabase import Client, create_client

logger = logging.getLogger(__name__)

# Roda também fora do servidor (python -m app.scrapers.update_smogon), então lê o .env do backend por conta própria.
env_path = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(dotenv_path=env_path)

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
    raise ValueError(f"As variáveis não foram encontradas em: {env_path}")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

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

# Linhas enviadas ao Supabase por requisição de upsert.
UPSERT_BATCH_SIZE = 200
REQUEST_TIMEOUT_S = 60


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


def previous_month(today: Optional[datetime.date] = None) -> str:
    """Mês mais recente publicado pela Smogon (AAAA-MM): o anterior ao corrente."""
    today = today or datetime.date.today()
    return (today.replace(day=1) - datetime.timedelta(days=1)).strftime("%Y-%m")


def run_sync(
    date: Optional[str] = None,
    tiers: Optional[List[str]] = None,
) -> dict:
    """Executa a sincronização completa de estatísticas da Smogon no Supabase.

    Para cada tier, baixa o arquivo de moveset e o de estatísticas gerais,
    faz o parsing, limpa as linhas antigas do tier/mês e faz upsert dos dados.
    Sem ``date``, sincroniza o mês anterior ao corrente.

    Retorna um resumo com os tiers processados e a quantidade de Pokémons.
    """
    date = date or previous_month()
    if tiers is None:
        tiers = DEFAULT_TIERS_GEN9

    results = {
        "date": date,
        "tiers_processados": [],
        "total_pokemons": 0,
        "errors": [],
    }

    for tier_base in tiers:
        # O arquivo da Smogon segue o padrão: <tier>-0.txt
        tier_file = f"{tier_base}-0"

        url_general = f"https://www.smogon.com/stats/{date}/{tier_file}.txt"
        url_moveset = f"https://www.smogon.com/stats/{date}/moveset/{tier_file}.txt"

        logger.info("Smogon %s: baixando %s e %s", tier_base, url_general, url_moveset)
        resp_general = requests.get(url_general, timeout=REQUEST_TIMEOUT_S)
        resp_moveset = requests.get(url_moveset, timeout=REQUEST_TIMEOUT_S)

        if resp_moveset.status_code != 200:
            msg = f"Moveset de {tier_base} indisponível (HTTP {resp_moveset.status_code}); tier pulado."
            logger.warning(msg)
            results["errors"].append({tier_base: msg})
            continue

        moveset_data = parse_moveset_stats(resp_moveset.text)
        if resp_general.status_code == 200:
            general_data = parse_general_stats(resp_general.text)
        else:
            logger.warning(
                "Uso geral de %s indisponível (HTTP %s); usage_percent fica vazio.",
                tier_base, resp_general.status_code,
            )
            general_data = {}

        # Apaga o tier/mês antes do upsert para não sobrar Pokémon que saiu do arquivo da Smogon.
        supabase.table("smogon_stats").delete().eq("tier", tier_base).eq("date_month", f"{date}-01").execute()

        payloads = [
            {
                "name": poke["name"],
                "tier": tier_base,
                "date_month": f"{date}-01",
                "raw_count": poke["raw_count"],
                "usage_percent": general_data.get(poke["name"], {}).get("usage_percentage"),
                "abilities": poke["abilities"],
                "items": poke["items"],
                "spreads": poke["spreads"],
                "moves": poke["moves"],
                "tera_types": poke["tera_types"],
                "teammates": poke["teammates"],
                "checks_and_counters": poke["checks_and_counters"],
            }
            for poke in moveset_data
        ]

        for start in range(0, len(payloads), UPSERT_BATCH_SIZE):
            supabase.table("smogon_stats").upsert(
                payloads[start:start + UPSERT_BATCH_SIZE], on_conflict="name,tier,date_month"
            ).execute()
        count = len(payloads)

        results["tiers_processados"].append({
            "tier": tier_base,
            "pokemons": count,
        })
        results["total_pokemons"] += count
        logger.info("Smogon %s: %d Pokémon gravados", tier_base, count)

    logger.info(
        "Sincronização da Smogon (%s): %d tiers, %d Pokémon, %d erros",
        date, len(results["tiers_processados"]), results["total_pokemons"], len(results["errors"]),
    )
    return results


if __name__ == "__main__":
    # Uso: python -m app.scrapers.update_smogon [AAAA-MM]
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    summary = run_sync(date=sys.argv[1] if len(sys.argv) > 1 else None)
    # Código de saída != 0 para quem agendou a execução marcá-la como falhada.
    sys.exit(1 if summary["errors"] or not summary["tiers_processados"] else 0)

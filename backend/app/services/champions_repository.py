"""Tabelas do Pokémon Champions e as consultas da recomendação: formatos e roster legal."""

from typing import Optional, Set

from supabase import Client

from app.services.champions_names import split_mega
from app.services.showdown_data import to_id

FORMATS_TABLE = "champions_formats"
ROSTER_TABLE = "champions_roster"
TEAMS_TABLE = "champions_teams"
WIN_RATES_TABLE = "champions_win_rates"
SNAPSHOTS_TABLE = "champions_usage_snapshots"
BUILDS_TABLE = "champions_builds"
TOURNAMENTS_TABLE = "champions_tournaments"
SUMMARY_TABLE = "champions_team_summary"


def resolve_format(sb: Client, format_id: Optional[str]) -> str:
    """O formato pedido, se existir; sem formato, o VGC ativo (o formato oficial do jogo). ValueError se não houver."""
    formats = sb.table(FORMATS_TABLE).select("id, regulation, mode, active").execute().data or []
    if format_id is None:
        active = [row for row in formats if row["active"]]
        if not active:
            raise ValueError("Nenhum formato do Champions ativo.")
        return max(active, key=lambda row: (row["mode"] == "doubles", row["regulation"]))["id"]
    if not any(row["id"] == format_id for row in formats):
        raise ValueError(f"Formato do Champions desconhecido: '{format_id}'.")
    return format_id


def roster_ids(sb: Client, format_id: str) -> Set[str]:
    rows = sb.table(ROSTER_TABLE).select("pokemon").eq("format_id", format_id).execute().data or []
    return {to_id(row["pokemon"]) for row in rows}


def in_roster(name: str, ids: Set[str]) -> bool:
    """Um Mega está no roster quando a espécie base está (o roster lista espécies, não formas de Mega)."""
    return to_id(name) in ids or to_id(split_mega(name).base) in ids

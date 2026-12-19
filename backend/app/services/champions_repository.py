"""Consultas e contas do Pokémon Champions compartilhadas pelos endpoints e pela recomendação."""

import re
from typing import Any, Dict, Iterable, List, Optional, Set

from supabase import Client

from app.services.champions_names import split_mega
from app.services.smogon_repository import latest_date, month_start, rows_at

FORMATS_TABLE = "champions_formats"
ROSTER_TABLE = "champions_roster"
TEAMS_TABLE = "champions_teams"
WIN_RATES_TABLE = "champions_win_rates"
SNAPSHOTS_TABLE = "champions_usage_snapshots"
BUILDS_TABLE = "champions_builds"


def to_id(name: str) -> str:
    """Nome → ID do Showdown: 'Ninetales-Alola' → 'ninetalesalola'."""
    return re.sub(r"[^a-z0-9]", "", name.lower())


def list_formats(sb: Client) -> List[Dict[str, Any]]:
    rows = sb.table(FORMATS_TABLE).select("*").execute().data or []
    # Ativos primeiro, duplas (VGC) antes de simples e, em cada grupo, a regulation mais nova.
    rows.sort(key=lambda row: row["regulation"], reverse=True)
    return sorted(rows, key=lambda row: (not row["active"], row["mode"] != "doubles"))


def resolve_format(sb: Client, format_id: Optional[str]) -> str:
    """O formato pedido, se existir; sem formato, o VGC ativo (o formato oficial do jogo). ValueError se não houver."""
    formats = list_formats(sb)
    if format_id is None:
        active = [row for row in formats if row["active"]]
        if not active:
            raise ValueError("Nenhum formato do Champions ativo.")
        return active[0]["id"]
    if not any(row["id"] == format_id for row in formats):
        raise ValueError(f"Formato do Champions desconhecido: '{format_id}'.")
    return format_id


def roster_of(sb: Client, format_id: str) -> List[Dict[str, Any]]:
    return (sb.table(ROSTER_TABLE).select("pokemon, mega_capable").eq("format_id", format_id).execute().data) or []


def roster_ids(sb: Client, format_id: str) -> Set[str]:
    return {to_id(row["pokemon"]) for row in roster_of(sb, format_id)}


def in_roster(name: str, ids: Set[str]) -> bool:
    """Um Mega está no roster quando a espécie base está (o roster lista espécies, não formas de Mega)."""
    return to_id(name) in ids or to_id(split_mega(name).base) in ids


def win_rates(sb: Client, format_id: str, date: str) -> Dict[str, float]:
    rows = (
        sb.table(WIN_RATES_TABLE).select("pokemon, win_rate")
        .eq("format_id", format_id).eq("date_month", month_start(date)).execute().data
    ) or []
    return {row["pokemon"]: float(row["win_rate"]) for row in rows}


def usage_rows(sb: Client, format_id: str, columns: str) -> tuple:
    """(mês, linhas do mês mais recente do formato). ValueError sem dados."""
    date = latest_date(sb, format_id)
    if date is None:
        raise ValueError(f"Sem estatísticas para o formato '{format_id}'.")
    return date, rows_at(sb, format_id, date, columns)


def weighted_shares(rows: Iterable[Dict[str, Any]], field: str, limit: int) -> List[Dict[str, Any]]:
    """Uso estimado de cada item/habilidade em % dos times: soma, em cada Pokémon, uso × percentual da escolha."""
    totals: Dict[str, float] = {}
    for row in rows:
        usage = row.get("usage_percent") or 0.0
        for name, percent in (row.get(field) or {}).items():
            if name.lower() in ("nothing", "other"):
                continue
            totals[name] = totals.get(name, 0.0) + usage * percent / 100
    ranked = sorted(totals.items(), key=lambda pair: pair[1], reverse=True)[:limit]
    return [{"name": name, "percent": round(value, 2)} for name, value in ranked]


def top_cores(rows: List[Dict[str, Any]], limit: int) -> List[Dict[str, Any]]:
    """Pares mais frequentes: % de times com A e B, pela média das duas visões (uso de A × parceiro B em A, e vice-
    versa). Os parceiros do Smogon são o % dos times de cada Pokémon que também levam o outro."""
    by_name = {row["name"]: row for row in rows}
    pairs: Dict[tuple, List[float]] = {}
    for row in rows:
        usage = row.get("usage_percent") or 0.0
        for mate, percent in (row.get("teammates") or {}).items():
            if mate not in by_name or mate == row["name"]:
                continue
            key = tuple(sorted((row["name"], mate)))
            pairs.setdefault(key, []).append(usage * percent / 100)
    scored = [(key, sum(values) / len(values)) for key, values in pairs.items()]
    scored.sort(key=lambda pair: pair[1], reverse=True)
    return [{"pokemon": list(key), "percent": round(value, 2)} for key, value in scored[:limit]]



def latest_builds(sb: Client, format_id: str, pokemon: str, limit: int = 3) -> List[Dict[str, Any]]:
    """Builds do snapshot semanal mais recente do formato para uma espécie (nome do Showdown)."""
    latest = (
        sb.table(BUILDS_TABLE).select("snapshot_date").eq("format_id", format_id)
        .order("snapshot_date", desc=True).limit(1).execute().data
    ) or []
    if not latest:
        return []
    return (
        sb.table(BUILDS_TABLE).select("rank, share_pct, teams, item, ability, moves")
        .eq("format_id", format_id).eq("snapshot_date", latest[0]["snapshot_date"]).eq("pokemon", pokemon)
        .order("rank").limit(limit).execute().data
    ) or []

from typing import List, Literal, Optional

from pydantic import BaseModel, Field

from app.schemas.pokemon_stats import PokemonStatsResponse

SOURCE = "Smogon/Showdown"


class ChampionsFormat(BaseModel):
    id: str = Field(..., description="ID do formato no Showdown (ex: 'gen9championsvgc2026regmc').")
    label: str = Field(..., description="Nome curto (ex: 'VGC 2026 Reg M-C').")
    regulation: str = Field(..., description="Regulation do jogo (ex: 'M-C').")
    mode: Literal["singles", "doubles"]
    active: bool
    start_date: Optional[str] = None
    end_date: Optional[str] = None


class ChampionsFormatsResponse(BaseModel):
    formats: List[ChampionsFormat]


class UsageEntry(BaseModel):
    name: str = Field(..., description="Nome no Smogon; cada Mega conta à parte (ex: 'Charizard-Mega-Y').")
    base_species: str = Field(..., description="Espécie base (ex: 'Charizard').")
    mega: bool
    usage_percent: Optional[float] = None
    raw_count: Optional[int] = None
    win_rate: Optional[float] = Field(None, description="Win rate do Pikalytics, quando houver (só os mais usados).")


class Share(BaseModel):
    name: str
    percent: float = Field(..., description="Percentual estimado de times com o item, a habilidade ou o par.")


class Core(BaseModel):
    pokemon: List[str] = Field(..., min_length=2, max_length=2)
    percent: float


class ChampionsUsageResponse(BaseModel):
    format: str
    date: str = Field(..., description="Mês dos dados (ex: '2026-11').")
    source: str = SOURCE
    usage: List[UsageEntry]
    cores: List[Core] = Field(default_factory=list, description="Pares mais frequentes, pelos parceiros de time.")
    items: List[Share] = Field(default_factory=list)
    abilities: List[Share] = Field(default_factory=list)


class ChampionsPokemonResponse(PokemonStatsResponse):
    source: str = SOURCE
    base_species: str
    mega: bool


class ChampionsRosterEntry(BaseModel):
    pokemon: str
    mega_capable: bool


class ChampionsRosterResponse(BaseModel):
    format: str
    roster: List[ChampionsRosterEntry]


class TeamMember(BaseModel):
    name: str
    item: Optional[str] = None
    ability: Optional[str] = None
    moves: List[str] = Field(default_factory=list)
    spread: Optional[str] = None


class ChampionsTeam(BaseModel):
    format_id: str
    date: Optional[str] = None
    placement: Optional[int] = None
    record: Optional[str] = None
    player: Optional[str] = None
    event: str
    pokemon: List[TeamMember]
    source_url: Optional[str] = None


class ChampionsTeamsResponse(BaseModel):
    format: str
    source: str = "Pikalytics"
    teams: List[ChampionsTeam]


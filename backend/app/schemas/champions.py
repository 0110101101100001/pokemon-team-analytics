from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, Field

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


class ChampionsSet(BaseModel):
    rank: int
    share_pct: float = Field(..., description="% dos times de torneio do Pokémon com este set.")
    teams: Optional[int] = None
    item: Optional[str] = None
    ability: Optional[str] = None
    moves: List[str] = Field(default_factory=list)


class PointsSpread(BaseModel):
    nature: str
    points: Dict[str, int] = Field(..., description="Pontos de atributo (0 a 32 cada, 66 no total), não EVs.")
    percent: float


class MetaSpeed(BaseModel):
    speed: int
    percent: float = Field(..., description="% dos spreads do chaos que dão esta velocidade.")


class ChampionsSpeed(BaseModel):
    base: int
    neutral: int
    positive: int
    scarf: int
    tailwind: int
    trick_room: int = Field(..., description="Zero pontos e natureza negativa.")
    meta: List[MetaSpeed] = Field(default_factory=list)


class ChampionsPokemonResponse(BaseModel):
    name: str
    format: str
    base_species: str
    mega: bool
    date: Optional[str] = Field(None, description="Mês do chaos (ex: '2026-11'); null sem uso registrado.")
    usage_percent: Optional[float] = None
    source: str = SOURCE
    sets_source: str = "Pikalytics"
    sets: List[ChampionsSet] = Field(default_factory=list, description="Até 3 builds do snapshot semanal mais recente.")
    moves: List[Share] = Field(default_factory=list)
    items: List[Share] = Field(default_factory=list)
    abilities: List[Share] = Field(default_factory=list)
    natures: List[Share] = Field(default_factory=list)
    spreads: List[PointsSpread] = Field(default_factory=list)
    teammates: List[Share] = Field(default_factory=list)
    speed: Optional[ChampionsSpeed] = Field(None, description="Nível 50; null se os atributos base não carregarem.")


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


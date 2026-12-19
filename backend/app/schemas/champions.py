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
    share_of_species: float = Field(..., description="% dos times de torneio da forma com este set.")
    teams: int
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
    sets: List[ChampionsSet] = Field(default_factory=list, description="Até 3 builds dos times do Limitless.")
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
    species: str = Field(..., description="Espécie antes de megaevoluir, no nome do Showdown (ex: 'Raichu').")
    form: str = Field(..., description="Forma de batalha (ex: 'Raichu-Mega-Y' com a Raichunite Y).")
    item: Optional[str] = None
    ability: Optional[str] = None
    moves: List[str] = Field(default_factory=list)
    mega: bool = False
    nature: Optional[str] = None


class TournamentRef(BaseModel):
    id: str
    name: str
    date: str
    players: int
    url: str


class ChampionsTeam(BaseModel):
    tournament_id: str
    player_id: str
    player_name: Optional[str] = None
    country: Optional[str] = None
    placing: Optional[int] = None
    wins: int
    losses: int
    ties: int
    pokemon: List[TeamMember]
    archetypes: List[str] = Field(default_factory=list)
    score: Optional[float] = None
    top_rank: Optional[int] = Field(None, description="Posição entre os 200 melhores da janela de 28 dias.")
    source_url: str
    tournament: Optional[TournamentRef] = None


class ChampionsTeamsResponse(BaseModel):
    format: str
    source: str = "Limitless"
    page: int
    pages: int
    total: int
    teams: List[ChampionsTeam]


class Combo(BaseModel):
    pokemon: List[str]
    teams: int
    percent: float = Field(..., description="% de todos os times de torneio do período.")


class ArchetypeStat(BaseModel):
    key: str
    label: str
    teams: int
    percent: float = Field(..., description="% dos 200 melhores times; um time pode ter vários arquétipos.")
    example: Optional[ChampionsTeam] = None


class Highlight(BaseModel):
    pokemon: str
    percent: float


class ChampionsTeamsSummary(BaseModel):
    format: str
    source: str = "Limitless"
    computed_at: str
    teams: int
    tournaments: int
    top_size: int
    archetypes: List[ArchetypeStat]
    pairs: List[Combo]
    cores: List[Combo]
    top_pokemon: Optional[Highlight] = None
    top_mega: Optional[Highlight] = None


class Partner(BaseModel):
    pokemon: str
    teams: int


class ChampionsBuild(BaseModel):
    species: str
    form: str
    mega: bool
    item: Optional[str] = None
    ability: Optional[str] = None
    moves: List[str]
    teams: int
    share_of_species: float
    win_rate: Optional[float] = None
    win_delta: Optional[float] = Field(None, description="Pontos percentuais acima ou abaixo da média da forma.")
    nature: Optional[str] = None
    points: Optional[Dict[str, int]] = None
    partners: List[Partner] = Field(default_factory=list)
    super_effective: List[str] = Field(default_factory=list)
    resisted: List[str] = Field(default_factory=list)
    targets: int
    tier: Optional[str] = None


class ChampionsBuildsResponse(BaseModel):
    format: str
    source: str = "Limitless"
    page: int
    pages: int
    total: int
    builds: List[ChampionsBuild]

"""Recorte dos dados do Showdown usado nos testes do Champions (só os campos que os cálculos leem)."""

from app.services.showdown_data import ShowdownData


def _mon(name, types, ability, **extra):
    return {"name": name, "types": types, "abilities": {"0": ability}, **extra}


POKEDEX = {
    "charizard": _mon("Charizard", ["Fire", "Flying"], "Blaze"),
    "charizardmegay": _mon("Charizard-Mega-Y", ["Fire", "Flying"], "Drought", baseSpecies="Charizard",
                           forme="Mega-Y", requiredItem="Charizardite Y"),
    "charizardmegax": _mon("Charizard-Mega-X", ["Fire", "Dragon"], "Tough Claws", baseSpecies="Charizard",
                           forme="Mega-X", requiredItem="Charizardite X"),
    "raichu": _mon("Raichu", ["Electric"], "Static"),
    "raichumegay": _mon("Raichu-Mega-Y", ["Electric"], "Unknown", baseSpecies="Raichu", forme="Mega-Y",
                        requiredItem="Raichunite Y"),
    "gengar": _mon("Gengar", ["Ghost", "Poison"], "Cursed Body"),
    "gengarmega": _mon("Gengar-Mega", ["Ghost", "Poison"], "Shadow Tag", baseSpecies="Gengar", forme="Mega",
                       requiredItem="Gengarite"),
    "incineroar": _mon("Incineroar", ["Fire", "Dark"], "Intimidate"),
    "heatran": _mon("Heatran", ["Fire", "Steel"], "Flash Fire"),
    "rillaboom": _mon("Rillaboom", ["Grass"], "Grassy Surge"),
    "whimsicott": _mon("Whimsicott", ["Grass", "Fairy"], "Prankster"),
    "torkoal": _mon("Torkoal", ["Fire"], "Drought"),
    "pelipper": _mon("Pelipper", ["Water", "Flying"], "Drizzle"),
    "farigiraf": _mon("Farigiraf", ["Normal", "Psychic"], "Armor Tail"),
    "rotomwash": _mon("Rotom-Wash", ["Electric", "Water"], "Levitate"),
    "indeedeef": _mon("Indeedee-F", ["Psychic", "Normal"], "Psychic Surge", baseSpecies="Indeedee", forme="F"),
    "floette": _mon("Floette", ["Fairy"], "Flower Veil"),
    "floetteeternal": _mon("Floette-Eternal", ["Fairy"], "Flower Veil", baseSpecies="Floette", forme="Eternal"),
    "floettemega": _mon("Floette-Mega", ["Fairy"], "Fairy Aura", baseSpecies="Floette", forme="Mega",
                        requiredItem="Floettite"),
}


def _move(name, move_type, category="Physical"):
    return {"name": name, "type": move_type, "category": category}


MOVES = {
    "grassyglide": _move("Grassy Glide", "Grass"),
    "woodhammer": _move("Wood Hammer", "Grass"),
    "highhorsepower": _move("High Horsepower", "Ground"),
    "fakeout": _move("Fake Out", "Normal"),
    "uturn": _move("U-turn", "Bug"),
    "protect": _move("Protect", "Normal", "Status"),
    "tailwind": _move("Tailwind", "Flying", "Status"),
    "trickroom": _move("Trick Room", "Psychic", "Status"),
    "perishsong": _move("Perish Song", "Normal", "Status"),
    "flareblitz": _move("Flare Blitz", "Fire"),
    "weatherball": _move("Weather Ball", "Normal", "Special"),
    "heatwave": _move("Heat Wave", "Fire", "Special"),
    "moonblast": _move("Moonblast", "Fairy", "Special"),
    "block": _move("Block", "Normal", "Status"),
}


def showdown_data() -> ShowdownData:
    return ShowdownData(pokedex=POKEDEX, moves=MOVES)


def member(species, moves, item=None, ability=None, nature="Adamant"):
    """Membro já normalizado, como o importador grava em champions_teams.pokemon."""
    data = showdown_data()
    entry = data.species(species)
    mega = data.mega_for(entry["name"], item) if item else None
    ability = ability or entry["abilities"]["0"]
    return {
        "species": entry["name"],
        "form": mega["name"] if mega else entry["name"],
        "item": item,
        "ability": ability,
        "effective_ability": mega["abilities"]["0"] if mega else ability,
        "moves": moves,
        "mega": bool(mega),
        "nature": nature,
    }

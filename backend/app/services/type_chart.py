"""Tabela de tipos (geração 6 em diante) e as habilidades que mudam a eficácia contra quem as tem."""

from typing import Iterable

# Multiplicador do ataque (chave de fora) contra cada tipo de defesa; o que falta vale 1.
_CHART = {
    "Normal": {"Rock": 0.5, "Ghost": 0, "Steel": 0.5},
    "Fire": {"Fire": 0.5, "Water": 0.5, "Grass": 2, "Ice": 2, "Bug": 2, "Rock": 0.5, "Dragon": 0.5, "Steel": 2},
    "Water": {"Fire": 2, "Water": 0.5, "Grass": 0.5, "Ground": 2, "Rock": 2, "Dragon": 0.5},
    "Electric": {"Water": 2, "Electric": 0.5, "Grass": 0.5, "Ground": 0, "Flying": 2, "Dragon": 0.5},
    "Grass": {
        "Fire": 0.5, "Water": 2, "Grass": 0.5, "Poison": 0.5, "Ground": 2, "Flying": 0.5, "Bug": 0.5, "Rock": 2,
        "Dragon": 0.5, "Steel": 0.5,
    },
    "Ice": {"Fire": 0.5, "Water": 0.5, "Grass": 2, "Ice": 0.5, "Ground": 2, "Flying": 2, "Dragon": 2, "Steel": 0.5},
    "Fighting": {
        "Normal": 2, "Ice": 2, "Poison": 0.5, "Flying": 0.5, "Psychic": 0.5, "Bug": 0.5, "Rock": 2, "Ghost": 0,
        "Dark": 2, "Steel": 2, "Fairy": 0.5,
    },
    "Poison": {"Grass": 2, "Poison": 0.5, "Ground": 0.5, "Rock": 0.5, "Ghost": 0.5, "Steel": 0, "Fairy": 2},
    "Ground": {"Fire": 2, "Electric": 2, "Grass": 0.5, "Poison": 2, "Flying": 0, "Bug": 0.5, "Rock": 2, "Steel": 2},
    "Flying": {"Electric": 0.5, "Grass": 2, "Fighting": 2, "Bug": 2, "Rock": 0.5, "Steel": 0.5},
    "Psychic": {"Fighting": 2, "Poison": 2, "Psychic": 0.5, "Dark": 0, "Steel": 0.5},
    "Bug": {
        "Fire": 0.5, "Grass": 2, "Fighting": 0.5, "Poison": 0.5, "Flying": 0.5, "Psychic": 2, "Ghost": 0.5,
        "Dark": 2, "Steel": 0.5, "Fairy": 0.5,
    },
    "Rock": {"Fire": 2, "Ice": 2, "Fighting": 0.5, "Ground": 0.5, "Flying": 2, "Bug": 2, "Steel": 0.5},
    "Ghost": {"Normal": 0, "Psychic": 2, "Ghost": 2, "Dark": 0.5},
    "Dragon": {"Dragon": 2, "Steel": 0.5, "Fairy": 0},
    "Dark": {"Fighting": 0.5, "Psychic": 2, "Ghost": 2, "Dark": 0.5, "Fairy": 0.5},
    "Steel": {"Fire": 0.5, "Water": 0.5, "Electric": 0.5, "Ice": 2, "Rock": 2, "Steel": 0.5, "Fairy": 2},
    "Fairy": {"Fire": 0.5, "Fighting": 2, "Poison": 0.5, "Dragon": 2, "Dark": 2, "Steel": 0.5},
}

# Habilidade do alvo → multiplicador por tipo de ataque. Imunidades (absorver, Levitate) valem 0.
ABILITY_MODIFIERS = {
    "Levitate": {"Ground": 0},
    "Earth Eater": {"Ground": 0},
    "Flash Fire": {"Fire": 0},
    "Well-Baked Body": {"Fire": 0},
    "Water Absorb": {"Water": 0},
    "Storm Drain": {"Water": 0},
    "Dry Skin": {"Water": 0},
    "Volt Absorb": {"Electric": 0},
    "Lightning Rod": {"Electric": 0},
    "Motor Drive": {"Electric": 0},
    "Sap Sipper": {"Grass": 0},
    "Thick Fat": {"Fire": 0.5, "Ice": 0.5},
    "Heatproof": {"Fire": 0.5},
    "Water Bubble": {"Fire": 0.5},
    "Purifying Salt": {"Ghost": 0.5},
}


def effectiveness(move_type: str, defender_types: Iterable[str], ability: str = "") -> float:
    multiplier = 1.0
    for defender in defender_types:
        multiplier *= _CHART.get(move_type, {}).get(defender, 1)
    return multiplier * ABILITY_MODIFIERS.get(ability, {}).get(move_type, 1)

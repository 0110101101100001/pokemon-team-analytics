import {
  BicepsFlexed, Bug, Circle, Droplet, Eye, Feather, Flame, FlaskConical, Gem, Ghost, Leaf, Moon, Mountain, PawPrint, Shield,
  Snowflake, Sparkles, Zap,
} from 'lucide-react';

/**
 * Ícone de cada tipo no miolo da roleta, do lucide (o projeto não tem ícones próprios de tipo). O lucide não tem
 * dragão: o Dragão leva a pegada de garra.
 */
export const TYPE_ICONS = {
  normal: Circle,
  fire: Flame,
  water: Droplet,
  electric: Zap,
  grass: Leaf,
  ice: Snowflake,
  fighting: BicepsFlexed,
  poison: FlaskConical,
  ground: Mountain,
  flying: Feather,
  psychic: Eye,
  bug: Bug,
  rock: Gem,
  ghost: Ghost,
  dragon: PawPrint,
  dark: Moon,
  steel: Shield,
  fairy: Sparkles,
};

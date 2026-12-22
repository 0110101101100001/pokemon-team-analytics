import { memoize } from './memoize';
import { supabase } from './supabase';
import { staleWhileRevalidate } from './persistentCache';
import { groupTrainers, toTeam } from '../utils/trainers';

// Leitura pública pela view pokemon_trainers (nomes em snake_case; security_invoker, vale o RLS
// pokemon_trainers_public_read da tabela PokemonTrainers): vai direto ao Supabase, sem o backend no Render.
const TABLE = 'pokemon_trainers';
const CARD_COLUMNS = [
  'card_id', 'generation', 'region', 'games_label', 'games_json', 'battle_stage', 'role', 'order', 'location', 'badge_name',
  'trainer_name', 'trainer_slug', 'team_variant', 'specialty_type', 'battle_gimmick', 'ace_pokemon_slug',
  'avg_level', 'team_size', 'multi_battle',
];
const LIST_COLUMNS = CARD_COLUMNS.join(', ');
const FULL_COLUMNS = [...CARD_COLUMNS, 'team_json'].join(', ');
// A tabela muda direto no Supabase, sem deploy: a lista guardada aparece na hora e é sempre conferida com o banco
// (staleWhileRevalidate). Para descartar o que já está guardado em todos os navegadores, suba CACHE_VERSION
// (services/persistentCache.js).
const LIST_CACHE_KEY = 'supabase:pokemon_trainers:list';

async function selectRows(columns, filter = (query) => query) {
  const { data, error } = await filter(supabase.from(TABLE).select(columns));
  if (error) throw error;
  return data;
}

const trainerListeners = new Set();
let trainersRequest = null;

/** Avisa `listener(trainers)` quando a lista do banco chegar diferente da guardada. Devolve o cancelamento. */
export function subscribeTrainers(listener) {
  trainerListeners.add(listener);
  return () => trainerListeners.delete(listener);
}

/**
 * Todos os treinadores, agrupados, sem os times (team_json é quase metade do peso da tabela). Vem do IndexedDB na
 * hora, quando houver, e é revalidada no Supabase a cada visita; quem precisa da versão nova assina subscribeTrainers.
 */
export function fetchTrainers() {
  trainersRequest ??= staleWhileRevalidate(LIST_CACHE_KEY, () => selectRows(LIST_COLUMNS), (rows) => {
    const trainers = groupTrainers(rows);
    trainersRequest = Promise.resolve(trainers);
    trainerListeners.forEach((listener) => listener(trainers));
  })
    .then(groupTrainers)
    .catch((error) => {
      trainersRequest = null;
      throw error;
    });
  return trainersRequest;
}

/** Os mesmos treinadores com os times de todas as batalhas, para o seletor da Calculadora. */
export const fetchTrainersWithTeams = memoize(() => selectRows(FULL_COLUMNS).then(groupTrainers));

const teamsByIds = memoize((ids) => selectRows('card_id, team_json', (query) => query.in('card_id', ids.split('|')))
  .then((rows) => new Map(rows.map((row) => [row.card_id, toTeam(row.team_json)]))));

/** Times das batalhas pedidas: Map card_id → membros. Uma consulta por treinador por sessão. */
export const fetchTrainerTeams = (battleIds) => teamsByIds([...battleIds].sort().join('|'));

// Categorias das habilidades para o filtro da aba Habilidades, escritas à mão (a PokéAPI não classifica). Uma
// habilidade pode estar em várias; as que não aparecem aqui só não entram no filtro. O teste confere que todo slug
// existe em abilities.json.

export const ABILITY_CATEGORIES = [
  { value: 'weather', label: 'Clima' },
  { value: 'terrain', label: 'Terreno' },
  { value: 'immunity', label: 'Imunidade' },
  { value: 'offense', label: 'Mais dano' },
  { value: 'defense', label: 'Menos dano' },
  { value: 'entry', label: 'Ao entrar' },
  { value: 'priority', label: 'Prioridade' },
  { value: 'status', label: 'Status' },
  { value: 'stats', label: 'Atributos' },
  { value: 'switching', label: 'Troca' },
];

const BY_CATEGORY = {
  weather: [
    'drizzle', 'drought', 'sand-stream', 'snow-warning', 'desolate-land', 'primordial-sea', 'delta-stream',
    'cloud-nine', 'air-lock', 'orichalcum-pulse', 'swift-swim', 'chlorophyll', 'sand-rush', 'slush-rush',
    'solar-power', 'rain-dish', 'ice-body', 'dry-skin', 'sand-force', 'sand-veil', 'snow-cloak', 'hydration',
    'leaf-guard', 'forecast', 'flower-gift', 'protosynthesis', 'ice-face', 'sand-spit', 'harvest', 'overcoat',
  ],
  terrain: [
    'electric-surge', 'grassy-surge', 'misty-surge', 'psychic-surge', 'hadron-engine', 'surge-surfer', 'grass-pelt',
    'quark-drive', 'mimicry', 'seed-sower',
  ],
  immunity: [
    'levitate', 'flash-fire', 'volt-absorb', 'water-absorb', 'motor-drive', 'lightning-rod', 'storm-drain',
    'sap-sipper', 'dry-skin', 'earth-eater', 'well-baked-body', 'wind-rider', 'bulletproof', 'soundproof',
    'wonder-guard', 'overcoat', 'good-as-gold', 'dazzling', 'queenly-majesty', 'armor-tail', 'damp', 'sturdy',
    'magic-guard', 'magic-bounce', 'suction-cups', 'oblivious', 'inner-focus', 'own-tempo', 'scrappy', 'minds-eye',
  ],
  offense: [
    'huge-power', 'pure-power', 'adaptability', 'technician', 'sheer-force', 'tough-claws', 'iron-fist', 'strong-jaw',
    'mega-launcher', 'sharpness', 'reckless', 'hustle', 'guts', 'gorilla-tactics', 'aerilate', 'pixilate',
    'refrigerate', 'galvanize', 'normalize', 'tinted-lens', 'sniper', 'analytic', 'punk-rock', 'transistor',
    'dragons-maw', 'rocky-payload', 'steelworker', 'steely-spirit', 'water-bubble', 'sand-force', 'solar-power',
    'flare-boost', 'toxic-boost', 'supreme-overlord', 'sword-of-ruin', 'beads-of-ruin', 'parental-bond', 'skill-link',
    'liquid-voice', 'protean', 'libero', 'neuroforce', 'blaze', 'torrent', 'overgrow', 'swarm', 'rivalry',
    'merciless', 'super-luck', 'compound-eyes', 'no-guard', 'fairy-aura', 'dark-aura', 'aura-break', 'stakeout',
    'orichalcum-pulse', 'hadron-engine', 'protosynthesis', 'quark-drive', 'flash-fire', 'electromorphosis',
    'wind-power', 'battery', 'power-spot', 'stench',
  ],
  defense: [
    'multiscale', 'shadow-shield', 'filter', 'solid-rock', 'prism-armor', 'fur-coat', 'ice-scales', 'fluffy',
    'thick-fat', 'heatproof', 'water-bubble', 'sturdy', 'marvel-scale', 'tera-shell', 'purifying-salt',
    'punk-rock', 'tablets-of-ruin', 'vessel-of-ruin', 'battle-armor', 'shell-armor', 'friend-guard', 'disguise',
    'ice-face', 'grass-pelt', 'thermal-exchange', 'unaware', 'intimidate',
  ],
  entry: [
    'intimidate', 'download', 'drizzle', 'drought', 'sand-stream', 'snow-warning', 'electric-surge', 'grassy-surge',
    'misty-surge', 'psychic-surge', 'pressure', 'unnerve', 'trace', 'frisk', 'anticipation', 'forewarn',
    'intrepid-sword', 'dauntless-shield', 'screen-cleaner', 'neutralizing-gas', 'mold-breaker', 'teravolt',
    'turboblaze', 'supreme-overlord', 'costar', 'commander', 'orichalcum-pulse', 'hadron-engine', 'beads-of-ruin',
    'sword-of-ruin', 'tablets-of-ruin', 'vessel-of-ruin', 'zero-to-hero', 'imposter', 'desolate-land',
    'primordial-sea', 'delta-stream', 'air-lock', 'cloud-nine', 'curious-medicine', 'hospitality',
    'supersweet-syrup', 'tera-shift', 'teraform-zero', 'as-one-glastrier', 'as-one-spectrier',
  ],
  priority: [
    'prankster', 'gale-wings', 'triage', 'quick-draw', 'dazzling', 'queenly-majesty', 'armor-tail', 'stall',
    'mycelium-might', 'psychic-surge',
  ],
  status: [
    'immunity', 'insomnia', 'vital-spirit', 'limber', 'water-veil', 'magma-armor', 'own-tempo', 'oblivious',
    'inner-focus', 'leaf-guard', 'natural-cure', 'shed-skin', 'synchronize', 'poison-point', 'static', 'flame-body',
    'effect-spore', 'poison-touch', 'comatose', 'purifying-salt', 'pastel-veil', 'sweet-veil', 'aroma-veil', 'guts',
    'marvel-scale', 'quick-feet', 'toxic-boost', 'flare-boost', 'poison-heal', 'thermal-exchange', 'water-bubble',
    'good-as-gold', 'magic-bounce', 'early-bird', 'hydration', 'cute-charm', 'toxic-chain', 'poison-puppeteer',
    'cursed-body', 'merciless', 'corrosion',
  ],
  stats: [
    'intimidate', 'download', 'moxie', 'beast-boost', 'speed-boost', 'defiant', 'competitive', 'contrary', 'simple',
    'unaware', 'clear-body', 'white-smoke', 'full-metal-body', 'hyper-cutter', 'keen-eye', 'big-pecks',
    'mirror-armor', 'guard-dog', 'weak-armor', 'stamina', 'justified', 'rattled', 'anger-point', 'steam-engine',
    'moody', 'protosynthesis', 'quark-drive', 'intrepid-sword', 'dauntless-shield', 'supersweet-syrup',
    'sap-sipper', 'motor-drive', 'lightning-rod', 'storm-drain', 'opportunist', 'thermal-exchange', 'berserk',
    'anger-shell', 'chilling-neigh', 'grim-neigh', 'as-one-glastrier', 'as-one-spectrier', 'soul-heart',
    'well-baked-body', 'wind-rider', 'seed-sower', 'cotton-down', 'gooey', 'tangling-hair', 'minds-eye',
  ],
  switching: [
    'regenerator', 'natural-cure', 'shadow-tag', 'arena-trap', 'magnet-pull', 'emergency-exit', 'wimp-out',
    'zero-to-hero', 'suction-cups', 'guard-dog', 'run-away', 'neutralizing-gas', 'pressure',
  ],
};

/** slug → [categorias], na ordem de ABILITY_CATEGORIES. */
export const CATEGORIES_BY_ABILITY = (() => {
  const map = new Map();
  for (const { value } of ABILITY_CATEGORIES) {
    for (const slug of new Set(BY_CATEGORY[value])) map.set(slug, [...(map.get(slug) ?? []), value]);
  }
  return map;
})();

export const categoryLabel = (value) => ABILITY_CATEGORIES.find((category) => category.value === value)?.label ?? value;

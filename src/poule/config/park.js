/**
 * Le Poule Park: the coop's late game. Hens from before history (dino hens)
 * are dug up as DNA, hatched in the incubator, crossed into hybrids, shown
 * in enclosures to visitors who pay, and sent to fight in the arena.
 * It opens once the coop has laid PARK_UNLOCK eggs in all; it stays through moves.
 */

/** Eggs laid in all (lifetime) to open the park. */
export const PARK_UNLOCK = 1e24

/* ---------- Species ---------- */

/**
 * Rarities: how often digs find their DNA (and how much more: `haul`), the DNA a hatch takes, the
 * incubation time and what one creature brings in visitors (appeal).
 */
export const RARITIES = Object.freeze({
  common: { label: 'Commune', color: '#9aa3b5', find: 0.6, dna: 10, haul: 1, minutes: 10, appeal: 1 },
  rare: { label: 'Rare', color: '#3d8bff', find: 0.28, dna: 20, haul: 1.5, minutes: 30, appeal: 3 },
  epic: { label: 'Épique', color: '#a259ff', find: 0.1, dna: 30, haul: 2.5, minutes: 120, appeal: 8 },
  legendary: { label: 'Légendaire', color: '#ffb020', find: 0.02, dna: 45, haul: 4, minutes: 360, appeal: 20 },
  hybrid: { label: 'Hybride', color: '#ff4f8b', find: 0, dna: 0, haul: 0, minutes: 480, appeal: 45 },
})

/**
 * `hp`, `atk`, `spd`: level 1 stats. `habitat`: the enclosure's ground.
 * `skill`: what it does in a fight (see SKILLS). Hybrids have `parents`.
 */
export const SPECIES = Object.freeze(
  [
    { id: 'dodo', icon: '🦤', label: 'Dodo-poule', rarity: 'common', habitat: 'meadow', hp: 60, atk: 8, spd: 5, skill: 'tough', likes: ['nest', 'flowers'], group: [2, 5], diet: 'herb', blurb: 'Un peu lente, très solide, toujours contente.' },
    { id: 'velo', icon: '🦎', label: 'Vélocipoule', rarity: 'common', habitat: 'jungle', hp: 45, atk: 12, spd: 9, skill: 'swift', likes: ['tree', 'rock'], group: [3, 6], diet: 'meat', blurb: 'Elle court plus vite que son ombre.' },
    { id: 'coq', icon: '🐓', label: 'Coq des cavernes', rarity: 'common', habitat: 'meadow', hp: 55, atk: 10, spd: 7, skill: 'cry', likes: ['nest', 'rock'], group: [1, 3], diet: 'herb', blurb: 'Il chantait déjà avant le premier matin.' },
    { id: 'tricera', icon: '🦏', label: 'Tricératopoule', rarity: 'rare', habitat: 'meadow', hp: 90, atk: 11, spd: 4, skill: 'charge', likes: ['tree', 'flowers'], group: [2, 4], diet: 'herb', blurb: 'Trois cornes, un caractère de cochon.' },
    { id: 'ankylo', icon: '🐢', label: 'Ankylopoule', rarity: 'rare', habitat: 'desert', hp: 110, atk: 7, spd: 3, skill: 'shell', likes: ['rock', 'pond'], group: [1, 3], diet: 'herb', blurb: 'Une carapace et une queue-massue.' },
    { id: 'ptero', icon: '🦅', label: 'Ptéropoule', rarity: 'rare', habitat: 'cliff', hp: 50, atk: 13, spd: 11, skill: 'fly', likes: ['rock', 'nest'], group: [2, 5], diet: 'meat', blurb: 'Elle plane au-dessus du parc.' },
    { id: 'sarco', icon: '🐊', label: 'Sarcopoule', rarity: 'rare', habitat: 'lagoon', hp: 85, atk: 13, spd: 5, skill: 'bite', likes: ['pond', 'tree'], group: [1, 2], diet: 'meat', blurb: 'Des dents partout, même dans le bec.' },
    { id: 'stego', icon: '🦔', label: 'Stégopoule', rarity: 'epic', habitat: 'jungle', hp: 105, atk: 14, spd: 5, skill: 'spikes', likes: ['tree', 'pond'], group: [2, 4], diet: 'herb', blurb: 'Qui s’y frotte s’y pique.' },
    { id: 'brachio', icon: '🦕', label: 'Brachiopoule', rarity: 'epic', habitat: 'jungle', hp: 160, atk: 10, spd: 3, skill: 'tough', likes: ['tree', 'pond'], group: [2, 5], diet: 'herb', blurb: 'Son cou dépasse les nuages.' },
    { id: 'mosa', icon: '🐋', label: 'Mosapoule', rarity: 'epic', habitat: 'lagoon', hp: 130, atk: 15, spd: 6, skill: 'wave', likes: ['pond', 'rock'], group: [1, 3], diet: 'meat', blurb: 'La reine des lagons préhistoriques.' },
    { id: 'rex', icon: '🦖', label: 'Poulosaure Rex', rarity: 'legendary', habitat: 'jungle', hp: 140, atk: 21, spd: 6, skill: 'rage', likes: ['rock', 'tree'], group: [1, 1], diet: 'meat', blurb: 'La star du parc. Les visiteurs crient (de joie).' },
    { id: 'dragon', icon: '🐉', label: 'Dragopoule', rarity: 'legendary', habitat: 'cliff', hp: 125, atk: 19, spd: 10, skill: 'fire', likes: ['rock', 'nest'], group: [1, 2], diet: 'meat', blurb: 'On dit qu’elle couve dans un volcan.' },
    // Hybrids: crossed in the lab from two species.
    { id: 'archeo', icon: '🦚', label: 'Archéopoule', rarity: 'hybrid', habitat: 'cliff', parents: ['ptero', 'velo'], hp: 95, atk: 20, spd: 14, skill: 'fly', likes: ['tree', 'nest'], group: [2, 4], diet: 'meat', blurb: 'La toute première poule à plumes… paraît-il.' },
    { id: 'tank', icon: '🦣', label: 'Tankosaure', rarity: 'hybrid', habitat: 'desert', parents: ['tricera', 'ankylo'], hp: 230, atk: 16, spd: 4, skill: 'shell', likes: ['rock', 'flowers'], group: [1, 3], diet: 'herb', blurb: 'Rien ne l’arrête, surtout pas une clôture.' },
    { id: 'levia', icon: '🦑', label: 'Léviapoule', rarity: 'hybrid', habitat: 'lagoon', parents: ['brachio', 'mosa'], hp: 210, atk: 19, spd: 6, skill: 'wave', likes: ['pond', 'pond'], group: [1, 2], diet: 'meat', blurb: 'Elle vit au fond du lagon. Très au fond.' },
    { id: 'dracorex', icon: '🐲', label: 'Dracorex', rarity: 'hybrid', habitat: 'cliff', parents: ['rex', 'dragon'], hp: 200, atk: 30, spd: 9, skill: 'rage', likes: ['rock', 'rock'], group: [1, 1], diet: 'meat', blurb: 'Le cauchemar des renards.' },
    { id: 'licorne', icon: '🦄', label: 'Licornepoule', rarity: 'hybrid', habitat: 'meadow', parents: ['dodo', 'coq'], hp: 120, atk: 17, spd: 10, skill: 'heal', likes: ['flowers', 'nest'], group: [2, 5], diet: 'herb', blurb: 'Personne ne sait comment c’est arrivé.' },
  ].map((species) => Object.freeze(species)),
)
export const speciesById = (id) => SPECIES.find((s) => s.id === id) ?? null
export const BASE_SPECIES = Object.freeze(SPECIES.filter((s) => s.rarity !== 'hybrid'))
export const HYBRIDS = Object.freeze(SPECIES.filter((s) => s.rarity === 'hybrid'))

export const HABITATS = Object.freeze({
  meadow: { label: 'Prairie', ground: '#8fd36b', accent: '#6fb84f' },
  jungle: { label: 'Jungle', ground: '#4f9d58', accent: '#3a7d43' },
  desert: { label: 'Désert', ground: '#e9cf8b', accent: '#d4b66a' },
  cliff: { label: 'Falaise', ground: '#b9a993', accent: '#9a8a74' },
  lagoon: { label: 'Lagon', ground: '#59b8de', accent: '#3d9cc4' },
})

/** Fighting skills. */
export const SKILLS = Object.freeze({
  tough: { label: 'Costaude', detail: 'Encaisse 15 % de dégâts en moins.' },
  swift: { label: 'Fulgurante', detail: '20 % de chances de frapper deux fois.' },
  cry: { label: 'Cri de guerre', detail: 'Au début du combat, +10 % d’attaque à toute l’équipe.' },
  charge: { label: 'Charge', detail: 'Sa première attaque fait double dégâts.' },
  shell: { label: 'Carapace', detail: 'Encaisse 25 % de dégâts en moins.' },
  fly: { label: 'Vol', detail: '20 % de chances d’esquiver une attaque.' },
  bite: { label: 'Morsure', detail: 'Ses coups saignent : +3 % des PV max de la cible.' },
  spikes: { label: 'Piquants', detail: 'Renvoie 20 % des dégâts reçus.' },
  wave: { label: 'Raz-de-marée', detail: 'Frappe toute l’équipe adverse à 40 %.' },
  rage: { label: 'Rage', detail: '+40 % d’attaque sous la moitié de ses PV.' },
  fire: { label: 'Souffle de feu', detail: 'Frappe aussi la poule suivante à 50 %.' },
  heal: { label: 'Soin', detail: 'Soigne l’alliée la plus blessée de 12 % de ses PV max.' },
})

/* ---------- Digs ---------- */

/** Free digs a day; then each dig costs eggs: DIG_SECONDS of production, ×DIG_GROWTH at each paid dig of the day. */
export const FREE_DIGS = 5
export const DIG_SECONDS = 120
export const DIG_GROWTH = 1.5
export const MAX_PAID_DIGS = 10
/** What a dig gives: DNA of one species (`dna` min..max, × its rarity's haul), sometimes amber. */
export const DIG = Object.freeze({ dna: [4, 9], amberChance: 0.3, amber: [1, 2] })

/* ---------- Incubator and creatures ---------- */

export const INCUBATORS = 2
/**
 * Hatches a day at the normal price; after that, each one takes more DNA
 * (and amber): ×2 for the first extra one, ×3 for the next, and so on.
 */
export const HATCH_DAILY = 6
/** A third incubator, bought with park money. */
export const INCUBATOR_PRICE = 5000
/** Amber skips an incubation: one amber per this many minutes left (at least one). */
export const AMBER_MINUTES = 60
/** A creature's genes: each stat × (GENE_MIN..GENE_MAX), rolled at hatch. */
export const GENE_MIN = 0.85
export const GENE_MAX = 1.2
/** Chance a hatch is shiny (✨): +10 % stats, ×2 appeal. */
export const SHINY_CHANCE = 0.03
export const MAX_LEVEL = 30
/** Each level adds this share of the level 1 stats. */
export const LEVEL_STEP = 0.12
/** Feeding a creature to its next level: LEVEL_COST × LEVEL_GROWTH^(level − 1) park money. */
export const LEVEL_COST = 60
export const LEVEL_GROWTH = 1.35
export const MAX_CREATURES = 60

/** Crossing two species: both owned at HYBRID_LEVEL, and this DNA of each parent plus amber. */
export const HYBRID_LEVEL = 10
export const HYBRID_DNA = 30
export const HYBRID_AMBER = 5

/* ---------- The park ---------- */

/**
 * The park's map (8 × 12, seen like the defense arena): a path up the
 * middle, six enclosure plots and six kiosk spots.
 */
export const PARK_COLS = 8
export const PARK_ROWS = 12
export const PLOTS = Object.freeze([
  { c: 0, r: 0, w: 3, h: 3 },
  { c: 5, r: 0, w: 3, h: 3 },
  { c: 0, r: 4, w: 3, h: 3 },
  { c: 5, r: 4, w: 3, h: 3 },
  { c: 0, r: 8, w: 3, h: 3 },
  { c: 5, r: 8, w: 3, h: 3 },
])
export const KIOSK_SPOTS = Object.freeze([
  { c: 1, r: 3 },
  { c: 6, r: 3 },
  { c: 1, r: 7 },
  { c: 6, r: 7 },
  { c: 1, r: 11 },
  { c: 6, r: 11 },
])
/** Building the n-th enclosure (the first one is free). */
export const PLOT_PRICES = Object.freeze([0, 300, 1500, 6000, 25000, 100000])
/** Creatures an enclosure holds, by its level (1..3); the next level's price. */
export const ENCLOSURE_ROOM = Object.freeze([3, 5, 8])
export const ENCLOSURE_UPGRADE = Object.freeze([2000, 20000])

/** Kiosks: each level adds `per` to the park's income (×), up to 5 levels; level n costs price × growth^(n−1). */
export const KIOSKS = Object.freeze([
  { id: 'drinks', icon: '🥤', label: 'Buvette', per: 0.1, price: 400, growth: 3 },
  { id: 'shop', icon: '🛍️', label: 'Boutique souvenirs', per: 0.15, price: 900, growth: 3 },
  { id: 'fries', icon: '🍟', label: 'Friterie', per: 0.12, price: 600, growth: 3 },
  { id: 'carousel', icon: '🎠', label: 'Manège', per: 0.2, price: 2500, growth: 3.5 },
  { id: 'photo', icon: '📸', label: 'Photo avec un dino', per: 0.18, price: 1800, growth: 3.5 },
  { id: 'fountain', icon: '⛲', label: 'Fontaine', per: 0.08, price: 300, growth: 3 },
])
export const KIOSK_MAX = 5

/**
 * Money: each point of appeal brings this much a second. Appeal of a
 * creature: its rarity's × (1 + APPEAL_PER_LEVEL × (level − 1)) × 2 if shiny.
 * Each species on show adds VARIETY to the whole.
 */
export const MONEY_PER_APPEAL = 0.03
export const APPEAL_PER_LEVEL = 0.08
export const VARIETY = 0.06
/** The till fills while away, up to this many hours. */
export const TILL_HOURS = 12

/** The farm's production: + FAME_BONUS per power of ten of money the park made in all. */
export const FAME_BONUS = 0.15

/* ---------- Arena ---------- */

export const TEAM_SIZE = 3
export const MAX_ROUNDS = 40
/** Trainers to beat one after the other (the ladder); each a team scaled up. */
export const TRAINERS = 30
/** Fights against other players a day; points won or lost. */
export const ARENA_FIGHTS = 5
export const ARENA_START = 1000
export const ARENA_WIN = 25
export const ARENA_LOSS = 12
/** Rewards: a ladder win (first time), an arena win. */
export const LADDER_REWARD = Object.freeze({ amber: 2, money: 500, dna: 10 })
export const ARENA_REWARD = Object.freeze({ amber: 1, money: 300, dna: 6 })

export const TRAINER_NAMES = Object.freeze([
  'Mamie Germaine',
  'Le fermier d’à côté',
  'Capitaine Plumeau',
  'Docteur Coquille',
  'La Comtesse de Basse-Cour',
  'Gaston le Rancher',
  'Professeure Fossile',
  'Le Gardien du Volcan',
  'Les jumeaux Ergot',
  'La Reine des Œufs',
])

/* ---------- Happiness ---------- */

/**
 * Each species likes two decorations (`likes`), a group size (`group`:
 * min..max in its enclosure) and meat-eaters (`diet: 'meat'`) frighten the
 * plant-eaters of the enclosures next door. Happiness (0..100) changes what
 * an enclosure draws (×0.5 at 0, ×1.5 at 100) and how its hens fight.
 */
export const DECORS = Object.freeze([
  { id: 'rock', icon: '🪨', label: 'Rochers', price: 500 },
  { id: 'tree', icon: '🌳', label: 'Arbres', price: 800 },
  { id: 'pond', icon: '💧', label: 'Mare', price: 1200 },
  { id: 'nest', icon: '🪺', label: 'Nids', price: 600 },
  { id: 'flowers', icon: '🌸', label: 'Fleurs', price: 400 },
])
export const DECOR_SLOTS = 3
export const HAPPY = Object.freeze({ base: 40, like: 20, group: 20, lonely: -20, crowded: -15, scared: -25 })
/** Enclosures next to each other (plots by index): left and right of the path don't touch. */
export const NEIGHBOURS = Object.freeze([[2], [3], [0, 4], [1, 5], [2], [3]])

/* ---------- Lab ---------- */

/** Research bought with park money, level by level: level n costs price × growth^(n−1). */
export const RESEARCH = Object.freeze([
  { id: 'incub', icon: '⏱️', label: 'Couveuse rapide', detail: 'Éclosions 12 % plus rapides par niveau', max: 5, price: 2000, growth: 3 },
  { id: 'genes', icon: '🧬', label: 'Sélection', detail: 'Les poules naissent avec de meilleurs gènes', max: 5, price: 3000, growth: 3 },
  { id: 'digs', icon: '⛏️', label: 'Fouilles profondes', detail: '+1 fouille gratuite par jour et par niveau', max: 3, price: 2500, growth: 4 },
  { id: 'rare', icon: '🔍', label: 'Flair de paléontologue', detail: 'Plus d’ADN rare, épique et légendaire', max: 5, price: 4000, growth: 3 },
  { id: 'ads', icon: '📣', label: 'Publicité', detail: '+10 % de recettes par niveau', max: 5, price: 1500, growth: 3 },
  { id: 'train', icon: '🏋️', label: 'Entraînement', detail: '+5 % de PV et d’attaque en combat par niveau', max: 5, price: 3500, growth: 3 },
  { id: 'shiny', icon: '✨', label: 'Lumière noire', detail: '+2 % de chances d’une poule brillante par niveau', max: 3, price: 8000, growth: 4 },
])

/* ---------- Events ---------- */

/** A park event shows up about every EVENT_HOURS and waits EVENT_STAYS hours for an answer. */
export const EVENT_HOURS = 4
export const EVENT_STAYS = 6
/**
 * Each event has two choices. A choice: `cost` (park money, × the park's
 * hourly income, at least `min`), a reward, or a `chance` of success with
 * `win`/`lose` outcomes. Outcomes: money (× hourly income), amber, dna,
 * boost (income × `mult` for `hours`), egg (a free common hatch), dig.
 */
export const EVENTS = Object.freeze([
  {
    id: 'escape',
    icon: '🚨',
    title: 'Évasion !',
    text: 'Une poule a sauté la clôture et court vers la buvette.',
    choices: [
      { label: 'Appeler les gardiens', detail: 'Sûr, mais ça coûte', cost: 1, min: 200, outcome: { amber: 1 } },
      { label: 'La rattraper toi-même', detail: '60 % de réussite', chance: 0.6, win: { amber: 3, money: 1 }, lose: { boost: { mult: 0.5, hours: 2 } } },
    ],
  },
  {
    id: 'vip',
    icon: '🕶️',
    title: 'Un visiteur VIP',
    text: 'Une star de cinéma veut visiter le parc en privé.',
    choices: [
      { label: 'Lui faire la visite', detail: 'Il paie très bien', outcome: { money: 3 } },
      { label: 'Lui offrir une photo avec un dino', detail: 'Ça va faire parler', outcome: { boost: { mult: 2, hours: 3 } } },
    ],
  },
  {
    id: 'storm',
    icon: '⛈️',
    title: 'Tempête',
    text: 'Un gros orage arrive sur le parc.',
    choices: [
      { label: 'Fermer le parc 2 h', detail: 'Pas de recettes, pas de dégâts', outcome: { boost: { mult: 0, hours: 2 } } },
      { label: 'Rester ouvert', detail: '50 % : les visiteurs adorent… ou fuient', chance: 0.5, win: { money: 2 }, lose: { boost: { mult: 0.3, hours: 4 } } },
    ],
  },
  {
    id: 'fossil',
    icon: '🦴',
    title: 'Un fossile dans l’allée',
    text: 'Un enfant a trouvé un os qui dépasse du sol.',
    choices: [
      { label: 'Fouiller tout de suite', detail: 'ADN d’une espèce rare ou mieux', outcome: { dig: 'rare' } },
      { label: 'Le vendre à un musée', detail: 'De l’argent tout de suite', outcome: { money: 2 } },
    ],
  },
  {
    id: 'baby',
    icon: '🐣',
    title: 'Un œuf trouvé',
    text: 'Un œuf était caché sous un buisson du parc.',
    choices: [
      { label: 'Le couver', detail: 'Une poule commune, sans ADN', outcome: { egg: true } },
      { label: 'L’offrir au musée', detail: 'Contre de l’ambre', outcome: { amber: 2 } },
    ],
  },
  {
    id: 'press',
    icon: '📰',
    title: 'Le journal local',
    text: 'Une journaliste veut écrire sur ton parc.',
    choices: [
      { label: 'Accorder une interview', detail: 'Recettes ×2 pendant 4 h', outcome: { boost: { mult: 2, hours: 4 } } },
      { label: 'Payer une pub', detail: 'Recettes ×3 pendant 3 h', cost: 1.5, min: 300, outcome: { boost: { mult: 3, hours: 3 } } },
    ],
  },
])

/* ---------- Skills chosen with levels ---------- */

/** At these levels a hen picks one of two skills, for good. */
export const SKILL_LEVELS = Object.freeze([10, 20, 30])
export const PICKS = Object.freeze([
  [
    { id: 'vigor', icon: '❤️', label: 'Vigueur', detail: '+15 % de PV', hp: 0.15 },
    { id: 'fury', icon: '🔥', label: 'Furie', detail: '+12 % d’attaque', atk: 0.12 },
  ],
  [
    { id: 'quick', icon: '💨', label: 'Vivacité', detail: '+15 % de vitesse', spd: 0.15 },
    { id: 'keen', icon: '🎯', label: 'Œil vif', detail: '+12 % de coups critiques', crit: 0.12 },
  ],
  [
    { id: 'thorns', icon: '🌵', label: 'Épines', detail: 'Renvoie 12 % des dégâts reçus', thorns: 0.12 },
    { id: 'leech', icon: '🩸', label: 'Vampire', detail: 'Se soigne de 15 % des dégâts faits', leech: 0.15 },
  ],
])

/* ---------- Breeding ---------- */

/** Two hens of one species, both at BREED_LEVEL, give an egg: money, DNA of the species, and it counts as a hatch of the day. */
export const BREED_LEVEL = 5
export const BREED_DNA = 8
export const BREED_PRICE = 600
/** Chance of a colour mutation (rare looks that draw more visitors). */
export const MUTATION_CHANCE = 0.1
export const MUTATIONS = Object.freeze([
  { id: 'albino', icon: '🤍', label: 'Albinos', appeal: 0.3 },
  { id: 'gold', icon: '💛', label: 'Dorée', appeal: 0.5 },
  { id: 'night', icon: '🖤', label: 'Nocturne', appeal: 0.4 },
  { id: 'rainbow', icon: '🌈', label: 'Arc-en-ciel', appeal: 0.8, rare: true },
])

/* ---------- Leagues and encyclopedia ---------- */

export const LEAGUES = Object.freeze([
  { id: 'bronze', icon: '🥉', label: 'Bronze', from: 0, reward: { amber: 1, money: 300 } },
  { id: 'silver', icon: '🥈', label: 'Argent', from: 1100, reward: { amber: 2, money: 800 } },
  { id: 'gold', icon: '🥇', label: 'Or', from: 1250, reward: { amber: 3, money: 2000 } },
  { id: 'platinum', icon: '💠', label: 'Platine', from: 1400, reward: { amber: 5, money: 5000 } },
  { id: 'diamond', icon: '💎', label: 'Diamant', from: 1600, reward: { amber: 8, money: 12000 } },
  { id: 'legend', icon: '👑', label: 'Légende', from: 1850, reward: { amber: 12, money: 30000 } },
])

/** Encyclopedia: each species has these milestones; each one done adds DEX_BONUS to income and DEX_FIGHT to fighting. */
export const DEX_STEPS = Object.freeze([
  { id: 'seen', label: 'Première éclosion', test: (e) => e.hatched >= 1 },
  { id: 'herd', label: '5 éclosions', test: (e) => e.hatched >= 5 },
  { id: 'max', label: 'Une au niveau 30', test: (e) => e.best >= 30 },
  { id: 'shiny', label: 'Une brillante', test: (e) => e.shiny },
])
export const DEX_BONUS = 0.02
export const DEX_FIGHT = 0.005

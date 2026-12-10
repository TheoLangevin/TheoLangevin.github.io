/**
 * « Défends la ferme »: a tower defense on the farm. Foxes and their friends
 * walk a path towards the hen house; hens, dogs and machines stop them.
 * Everything here is data; the rules live in domain/defense/.
 *
 * Units: positions in tiles (the board is COLS × ROWS tiles), times in
 * seconds, speeds in tiles per second.
 */

export const COLS = 8
export const ROWS = 12

/** Eggs to protect: an enemy that reaches the hen house takes some. */
export const LIVES = 20
export const START_GOLD = 260
/** Seconds between two waves once the first has started (the next can be called early). */
export const WAVE_BREAK = 14
/** Gold for calling a wave early: per second left on the countdown. */
export const EARLY_GOLD = 2
/** A wave cleared pays this, plus WAVE_GOLD_PER × its number. */
export const WAVE_GOLD = 25
export const WAVE_GOLD_PER = 5
/** A tower sold gives back this share of what it cost. */
export const SELL_SHARE = 0.7
/** Lives left for 3 and 2 stars (1 star: any win). */
export const STARS_AT = Object.freeze({ 3: 18, 2: 10 })
export const STARS_PER_MAP = 3
/** Speeds of the game clock. */
export const SPEEDS = Object.freeze([1, 2, 3])

/* ---------- Maps ---------- */

/**
 * A path is a list of tile centres [col, row]; the first is off the board
 * (the entrance), the last too (the hen house). Segments are straight lines,
 * horizontal or vertical. Enemies spread over the paths in turn.
 */
export const MAPS = Object.freeze([
  {
    id: 'prairie',
    icon: '🌿',
    label: 'La Prairie',
    blurb: 'Un chemin tranquille. Les renards arrivent, à toi de jouer.',
    waves: 15,
    hard: 1,
    theme: { grass: '#8fd16a', grass2: '#82c55e', path: '#e8c98a', edge: '#cfa968', deco: ['🌼', '🌳', '🍄'] },
    paths: [
      [
        [1, -1],
        [1, 3],
        [6, 3],
        [6, 7],
        [2, 7],
        [2, 10],
        [5, 10],
        [5, 12],
      ],
    ],
  },
  {
    id: 'orchard',
    icon: '🍎',
    label: 'Le Verger',
    blurb: 'Un long zigzag entre les pommiers. Les rapaces s’en mêlent.',
    waves: 18,
    hard: 1.2,
    theme: { grass: '#7cc46a', grass2: '#70b85e', path: '#e0bd7d', edge: '#c39a5a', deco: ['🍎', '🌳', '🌷'] },
    paths: [
      [
        [6, -1],
        [6, 2],
        [1, 2],
        [1, 5],
        [6, 5],
        [6, 8],
        [1, 8],
        [1, 10],
        [4, 10],
        [4, 12],
      ],
    ],
  },
  {
    id: 'swamp',
    icon: '🐸',
    label: 'Le Marais',
    blurb: 'Deux chemins qui se rejoignent. Dans la boue, les ennemis glissent plus vite.',
    waves: 20,
    hard: 1.3,
    mods: { speed: 1.12 },
    theme: { grass: '#6fae7a', grass2: '#64a16f', path: '#9f8a5c', edge: '#7f6c43', deco: ['🪷', '🐸', '🌾'] },
    paths: [
      [
        [1, -1],
        [1, 5],
        [3, 5],
        [3, 9],
        [6, 9],
        [6, 12],
      ],
      [
        [6, -1],
        [6, 3],
        [4, 3],
        [4, 5],
        [3, 5],
        [3, 9],
        [6, 9],
        [6, 12],
      ],
    ],
  },
  {
    id: 'snow',
    icon: '❄️',
    label: 'La Neige',
    blurb: 'Il gèle : tes tours tirent un peu moins vite, sauf la Poule des glaces.',
    waves: 20,
    hard: 1.45,
    mods: { rate: 0.9 },
    theme: { grass: '#e6f0f7', grass2: '#d9e7f1', path: '#b8cfe0', edge: '#93b2c9', deco: ['⛄', '🌲', '❄️'] },
    paths: [
      [
        [-1, 1],
        [6, 1],
        [6, 4],
        [1, 4],
        [1, 7],
        [6, 7],
        [6, 10],
        [3, 10],
        [3, 12],
      ],
    ],
  },
  {
    id: 'desert',
    icon: '🏜️',
    label: 'Le Désert',
    blurb: 'Deux entrées, dont une sur le côté. L’or se fait rare.',
    waves: 22,
    hard: 1.6,
    mods: { bounty: 0.85 },
    theme: { grass: '#f1d79a', grass2: '#ead08e', path: '#d2a865', edge: '#b48748', deco: ['🌵', '🪨', '🐪'] },
    paths: [
      [
        [2, -1],
        [2, 3],
        [5, 3],
        [5, 6],
        [2, 6],
        [2, 9],
        [4, 9],
        [4, 12],
      ],
      [
        [8, 5],
        [7, 5],
        [7, 9],
        [4, 9],
        [4, 12],
      ],
    ],
  },
  {
    id: 'night',
    icon: '🌙',
    label: 'La Nuit',
    blurb: 'Dans le noir, tes tours voient moins loin. La grande finale.',
    waves: 25,
    hard: 1.65,
    mods: { range: 0.88 },
    theme: { grass: '#2f3b6b', grass2: '#2a3561', path: '#5b5f8a', edge: '#454975', deco: ['🌙', '🌲', '⭐'] },
    paths: [
      [
        [1, -1],
        [1, 2],
        [6, 2],
        [6, 5],
        [1, 5],
        [1, 8],
        [6, 8],
        [6, 10],
        [4, 10],
        [4, 12],
      ],
    ],
  },
])

/* ---------- Towers ---------- */

/**
 * Each tower has four levels: `cost[i]` builds (i = 0) or upgrades to level
 * i + 1. `dmg`, `rate` (seconds between shots), `range` (tiles) per level.
 * `air`: can hit flyers. Level 4 adds its `special`.
 */
export const TOWERS = Object.freeze([
  {
    id: 'dog',
    icon: '🐕',
    label: 'Chien de garde',
    detail: 'Mord vite ce qui passe tout près. Ne touche pas ce qui vole.',
    color: '#c98b4f',
    cost: [60, 50, 90, 160],
    dmg: [10, 17, 27, 42],
    rate: [0.55, 0.5, 0.45, 0.4],
    range: [1.4, 1.5, 1.6, 1.7],
    air: false,
    special: { label: 'Meute', detail: 'Mord deux ennemis à la fois.' },
  },
  {
    id: 'egg',
    icon: '🥚',
    label: 'Lance-œufs',
    detail: 'Tire de loin, touche aussi ce qui vole.',
    color: '#f3e7c9',
    cost: [75, 60, 110, 190],
    dmg: [12, 20, 32, 50],
    rate: [0.9, 0.85, 0.8, 0.7],
    range: [2.6, 2.8, 3, 3.3],
    air: true,
    special: { label: 'Œuf d’or', detail: '1 tir sur 4 fait triple dégâts.' },
  },
  {
    id: 'corn',
    icon: '🌽',
    label: 'Canon à maïs',
    detail: 'Explose sur un groupe. Lent, ne vise pas les oiseaux.',
    color: '#f2c232',
    cost: [120, 90, 150, 260],
    dmg: [20, 34, 52, 80],
    rate: [1.7, 1.6, 1.5, 1.4],
    range: [2.2, 2.3, 2.4, 2.6],
    splash: [0.9, 1, 1.1, 1.4],
    air: false,
    special: { label: 'Pop-corn', detail: 'L’explosion étourdit un instant.' },
  },
  {
    id: 'ice',
    icon: '❄️',
    label: 'Poule des glaces',
    detail: 'Ralentit les ennemis qu’elle touche.',
    color: '#9ad8f5',
    cost: [90, 70, 110, 200],
    dmg: [3, 5, 8, 12],
    rate: [0.8, 0.75, 0.7, 0.6],
    range: [2, 2.2, 2.4, 2.6],
    slow: [0.35, 0.42, 0.5, 0.55],
    air: true,
    special: { label: 'Blizzard', detail: 'Ralentit tout autour d’elle, tout le temps.' },
  },
  {
    id: 'zap',
    icon: '⚡',
    label: 'Poule-robot',
    detail: 'Un éclair qui saute d’ennemi en ennemi.',
    color: '#b9a3ff',
    cost: [160, 120, 190, 320],
    dmg: [18, 29, 44, 68],
    rate: [1.3, 1.2, 1.1, 1],
    range: [2.3, 2.4, 2.6, 2.8],
    chain: [3, 3, 4, 6],
    air: true,
    special: { label: 'Surcharge', detail: 'Six cibles, et l’armure ne compte plus.' },
  },
  {
    id: 'gold',
    icon: '🌟',
    label: 'Poule dorée',
    detail: 'Ne tire pas : rapporte de l’or à chaque vague et rend les tours voisines plus fortes.',
    color: '#ffc934',
    cost: [130, 110, 170, 280],
    income: [12, 22, 36, 60],
    aura: [0.1, 0.15, 0.2, 0.3],
    range: [1.6, 1.6, 1.8, 2],
    air: false,
    special: { label: 'Trésor', detail: '+2 pièces par ennemi vaincu près d’elle.' },
  },
])

/** How a tower picks its target. */
export const TARGETING = Object.freeze([
  { id: 'first', label: 'Le plus avancé' },
  { id: 'strong', label: 'Le plus costaud' },
  { id: 'close', label: 'Le plus proche' },
])

/* ---------- Enemies ---------- */

/**
 * hp and bounty at wave 1, before the map's difficulty. `lives`: eggs taken
 * at the hen house. `armor`: taken off each hit (never below a fifth).
 */
export const ENEMIES = Object.freeze([
  { id: 'fox', icon: '🦊', label: 'Renard', hp: 28, speed: 1, bounty: 6, lives: 1 },
  { id: 'weasel', icon: '🦡', label: 'Belette', hp: 22, speed: 1.75, bounty: 4, lives: 1, detail: 'Très rapide.' },
  { id: 'rat', icon: '🐀', label: 'Rat', hp: 10, speed: 1.3, bounty: 1, lives: 1, size: 0.7, detail: 'Arrive en meute.' },
  { id: 'wolf', icon: '🐺', label: 'Loup', hp: 95, speed: 0.75, bounty: 10, lives: 2, armor: 3, detail: 'Blindé : préfère les gros coups.' },
  { id: 'hawk', icon: '🦅', label: 'Rapace', hp: 30, speed: 1.35, bounty: 7, lives: 1, flying: true, detail: 'Vole tout droit vers la ferme.' },
  { id: 'owl', icon: '🦉', label: 'Hibou guérisseur', hp: 60, speed: 0.85, bounty: 9, lives: 1, heal: 0.05, detail: 'Soigne les ennemis autour de lui.' },
  { id: 'boar', icon: '🐗', label: 'Sanglier', hp: 170, speed: 0.6, bounty: 15, lives: 3, armor: 7, charge: true, detail: 'Très blindé, charge quand il est blessé.' },
  { id: 'king', icon: '🦊', crown: true, label: 'Renard Roi', hp: 1100, speed: 0.5, bounty: 90, lives: 10, armor: 4, summon: 'rat', boss: true, detail: 'Appelle des rats.' },
  { id: 'bear', icon: '🐻', label: 'Ours', hp: 2400, speed: 0.42, bounty: 160, lives: 15, armor: 10, boss: true, detail: 'Le boss final : énorme et blindé.' },
])

/** Health grows with the wave: × (1 + HP_GROWTH × (wave − 1)) × (1 + HP_CURVE × (wave − 1)²). */
export const HP_GROWTH = 0.11
export const HP_CURVE = 0.0035
/** Bounties grow slower. */
export const BOUNTY_GROWTH = 0.035
/** Endless mode: past the map's last wave, health grows this much more per wave. */
export const ENDLESS_GROWTH = 0.12

/* ---------- The hen's spells ---------- */

export const SPELLS = Object.freeze([
  { id: 'rain', icon: '🥚', label: 'Pluie d’œufs', detail: 'Touche une zone : gros dégâts.', cooldown: 30, dmg: 90, radius: 1.3, target: true },
  { id: 'cluck', icon: '📣', label: 'Cot-cot !', detail: 'Tous les ennemis ralentissent de moitié.', cooldown: 45, slow: 0.5, duration: 4 },
])

/* ---------- Progression ---------- */

/** Medals (🎖️) for a map: per new star, for its first win, per 5 waves of a new endless best, for the daily challenge. */
export const MEDALS = Object.freeze({ star: 2, win: 3, endless5: 1, daily: 3 })

/** The workshop: lasting upgrades bought with medals. Level n costs n × `price`. */
export const TECH = Object.freeze([
  { id: 'start-gold', icon: '🪙', label: 'Bourse de départ', detail: '+25 pièces au départ', per: 25, max: 3, price: 2 },
  { id: 'lives', icon: '🥚', label: 'Œufs de réserve', detail: '+3 œufs à protéger', per: 3, max: 2, price: 3 },
  { id: 'bounty', icon: '💰', label: 'Primes', detail: '+8 % d’or par ennemi', per: 0.08, max: 3, price: 2 },
  { id: 'dog', icon: '🐕', label: 'Crocs', detail: 'Chien : +15 % de dégâts', per: 0.15, max: 3, price: 2 },
  { id: 'egg', icon: '🥚', label: 'Bonne vue', detail: 'Lance-œufs : +10 % de portée', per: 0.1, max: 3, price: 2 },
  { id: 'corn', icon: '🌽', label: 'Gros grains', detail: 'Canon à maïs : +15 % de zone', per: 0.15, max: 3, price: 2 },
  { id: 'ice', icon: '❄️', label: 'Grand froid', detail: 'Poule des glaces : +5 % de ralentissement', per: 0.05, max: 3, price: 2 },
  { id: 'zap', icon: '⚡', label: 'Haute tension', detail: 'Poule-robot : +1 cible', per: 1, max: 2, price: 3 },
  { id: 'gold', icon: '🌟', label: 'Pépites', detail: 'Poule dorée : +20 % d’or par vague', per: 0.2, max: 3, price: 2 },
  { id: 'spells', icon: '⏱️', label: 'Poule pressée', detail: 'Sorts : −12 % d’attente', per: 0.12, max: 3, price: 3 },
  { id: 'rain', icon: '💥', label: 'Grosse averse', detail: 'Pluie d’œufs : +25 % de dégâts', per: 0.25, max: 3, price: 2 },
  { id: 'refund', icon: '♻️', label: 'Revente', detail: 'Revente : +10 % de ce que la tour a coûté', per: 0.1, max: 2, price: 3 },
])

/** Farm rewards: per new star (grain), for a map's first win, for the daily challenge, per 10 waves of a new endless best. */
export const FARM_REWARDS = Object.freeze({
  starGrain: 30,
  win: { tickets: 2, boosts: { 'prod-3': 1 } },
  daily: { tickets: 1, boosts: { 'golden-3': 1 } },
  endless10: { tickets: 1 },
})

/* ---------- Daily challenge and weekly endless ---------- */

export const DAILY_WAVES = 12
/** The daily challenge keeps this share of its map's extra difficulty. */
export const DAILY_HARD = 0

/** The day's twist, one per day. */
export const TWISTS = Object.freeze([
  { id: 'fast', icon: '💨', label: 'Ennemis pressés', detail: 'Tout le monde court 25 % plus vite.', mods: { speed: 1.25 } },
  { id: 'rich', icon: '💰', label: 'Ruée vers l’or', detail: 'Or ×1,5, mais les ennemis sont plus costauds.', mods: { bounty: 1.5, hp: 1.3 } },
  { id: 'no-corn', icon: '🚫', label: 'Pas de canon', detail: 'Le Canon à maïs est en panne aujourd’hui.', mods: { banned: 'corn' } },
  { id: 'birds', icon: '🦅', label: 'Nuée de rapaces', detail: 'Beaucoup plus d’oiseaux.', mods: { birds: true } },
  { id: 'armor', icon: '🛡️', label: 'Blindés', detail: '+4 d’armure pour tous.', mods: { armor: 4 } },
  { id: 'poor', icon: '🪫', label: 'Fauché', detail: 'Tu commences avec 40 % d’or en moins.', mods: { startGold: 0.6 } },
  { id: 'glass', icon: '🥚', label: 'Œufs fragiles', detail: 'Seulement 8 œufs à protéger.', mods: { lives: 8 } },
])

/** The endless board: best wave reached this week, on the week's map. */
export const MAX_WAVE = 500

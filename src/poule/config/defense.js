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
/** Interest: at each wave's end, this share of the gold kept (no more than INTEREST_CAP). */
export const INTEREST = 0.05
export const INTEREST_CAP = 20
/** Kills this close together (s) make a combo; every COMBO_STEP kills pay the combo's size. */
export const COMBO_WINDOW = 1.2
export const COMBO_STEP = 5
/** A card to pick every CARD_EVERY waves. */
export const CARD_EVERY = 5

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
    theme: { sky: '#a8dcf5', grass: '#8fd16a', grass2: '#82c55e', path: '#e8c98a', edge: '#cfa968', deco: ['🌼', '🌳', '🍄'] },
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
    theme: { sky: '#b6e3f2', grass: '#7cc46a', grass2: '#70b85e', path: '#e0bd7d', edge: '#c39a5a', deco: ['🍎', '🌳', '🌷'] },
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
    theme: { sky: '#9cc7b4', grass: '#6fae7a', grass2: '#64a16f', path: '#9f8a5c', edge: '#7f6c43', deco: ['🪷', '🐸', '🌾'] },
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
    hard: 1.3,
    mods: { rate: 0.9 },
    theme: { sky: '#cfe0ee', grass: '#e6f0f7', grass2: '#d9e7f1', path: '#b8cfe0', edge: '#93b2c9', deco: ['⛄', '🌲', '❄️'] },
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
    hard: 1.5,
    mods: { bounty: 0.85 },
    theme: { sky: '#f5d9a8', grass: '#f1d79a', grass2: '#ead08e', path: '#d2a865', edge: '#b48748', deco: ['🌵', '🪨', '🐪'] },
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
    hard: 1.58,
    mods: { range: 0.88 },
    theme: { sky: '#141a3a', grass: '#2f3b6b', grass2: '#2a3561', path: '#5b5f8a', edge: '#454975', deco: ['🌙', '🌲', '⭐'] },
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
  {
    id: 'river',
    icon: '🏞️',
    label: 'La Rivière',
    blurb: 'Une rivière coupe le pré : seuls les canards se posent sur l’eau. Les crocodiles en sortent.',
    waves: 26,
    hard: 1.66,
    favor: 'croc',
    water: [
      [3, 0], [3, 1], [4, 1], [4, 2], [4, 3], [5, 3], [5, 4], [5, 5], [6, 5], [6, 6], [7, 6], [7, 7],
    ],
    theme: { sky: '#a8dcf5', grass: '#86c96a', grass2: '#7abd5e', path: '#d9b67a', edge: '#b8935a', water: '#4aa8e0', deco: ['🌾', '🪷', '🌳'] },
    paths: [
      [
        [0, -1],
        [0, 4],
        [2, 4],
        [2, 8],
        [5, 8],
        [5, 10],
        [2, 10],
        [2, 12],
      ],
    ],
  },
  {
    id: 'volcano',
    icon: '🌋',
    label: 'Le Volcan',
    blurb: 'La lave brûle : tout le monde court. Trois chemins, et les pires boss. Le défi ultime.',
    waves: 30,
    hard: 1.82,
    favor: 'raccoon',
    mods: { speed: 1.08 },
    water: [
      [3, 5], [4, 5], [3, 6], [4, 6],
    ],
    theme: { sky: '#2a1512', grass: '#5a4a48', grass2: '#4f4140', path: '#8a6a55', edge: '#6b4f3e', water: '#ff6a2b', deco: ['🪨', '🔥', '🌋'] },
    paths: [
      [
        [1, -1],
        [1, 3],
        [3, 3],
        [3, 4],
        [5, 4],
        [5, 9],
        [3, 9],
        [3, 12],
      ],
      [
        [-1, 5],
        [1, 5],
        [1, 11],
        [3, 11],
        [3, 12],
      ],
      [
        [8, 1],
        [6, 1],
        [6, 2],
        [5, 2],
        [5, 4],
        [5, 9],
        [3, 9],
        [3, 12],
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
    unlock: 0,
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
    branch: { label: 'Molosse', detail: 'Un seul gros coup : dégâts ×1,8.', mul: { dmg: 1.8 } },
    skins: ['🐕', '🐩', '🦮'],
  },
  {
    id: 'egg',
    unlock: 0,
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
    branch: { label: 'Mitrailleuse', detail: 'Tire presque deux fois plus vite.', mul: { rate: 0.55 } },
    skins: ['🥚', '🐣', '🍳'],
  },
  {
    id: 'corn',
    unlock: 0,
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
    branch: { label: 'Grosse Bertha', detail: 'Explosion 50 % plus large et +30 % de dégâts.', mul: { splash: 1.5, dmg: 1.3 } },
    skins: ['🌽', '🍿', '🥖'],
  },
  {
    id: 'ice',
    unlock: 0,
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
    branch: { label: 'Givre tranchant', detail: 'Dégâts ×2,5 et +20 % de portée.', mul: { dmg: 2.5, range: 1.2 } },
    skins: ['❄️', '🧊', '☃️'],
  },
  {
    id: 'zap',
    unlock: 3,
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
    branch: { label: 'Foudre', detail: 'Deux cibles de moins, mais dégâts ×2.', mul: { dmg: 2, chain: -2 } },
    skins: ['⚡', '🤖', '🔋'],
  },
  {
    id: 'gold',
    unlock: 2,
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
    branch: { label: 'Banque', detail: 'Rapporte deux fois plus d’or par vague.', mul: { income: 2.2 } },
    skins: ['🌟', '👑', '💎'],
  },
  {
    id: 'honey',
    unlock: 5,
    icon: '🍯',
    label: 'Flaque de miel',
    detail: 'Se pose SUR le chemin : tout ce qui marche dedans colle et ralentit.',
    color: '#f0a92e',
    cost: [70, 60, 90, 150],
    slow: [0.4, 0.5, 0.6, 0.7],
    range: [0.6, 0.65, 0.7, 0.8],
    onPath: true,
    air: false,
    special: { label: 'Miel brûlant', detail: 'Fait aussi des dégâts à ceux qui collent.' },
    branch: { label: 'Grand pot', detail: '+60 % de zone et colle 10 % de plus.', mul: { range: 1.6, slow: 0.1 } },
    skins: ['🍯', '🧈', '🍮'],
  },
  {
    id: 'cow',
    unlock: 7,
    icon: '🐮',
    label: 'Vache qui rue',
    detail: 'Renvoie en arrière ce qui passe près d’elle (3 fois par ennemi au plus). Moins efficace sur les boss.',
    color: '#f5f5f5',
    cost: [110, 90, 140, 230],
    dmg: [6, 10, 16, 26],
    rate: [3, 2.8, 2.6, 2.2],
    range: [1.5, 1.6, 1.7, 1.9],
    push: [0.8, 0.95, 1.1, 1.4],
    air: false,
    special: { label: 'Ruade', detail: 'Étourdit aussi ceux qu’elle renvoie.' },
    branch: { label: 'Taureau', detail: 'Dégâts ×2,5 et renvoie 30 % plus loin.', mul: { dmg: 2.5, push: 1.3 } },
    skins: ['🐄', '🐂', '🦬'],
  },
  {
    id: 'duck',
    unlock: 9,
    icon: '🦆',
    label: 'Canard tireur',
    detail: 'Très longue portée, gros dégâts, mais lent. Peut se poser sur l’eau.',
    color: '#5fb36a',
    cost: [150, 120, 180, 300],
    dmg: [45, 75, 120, 190],
    rate: [2.2, 2.1, 2, 1.8],
    range: [4.5, 5, 5.5, 6.5],
    air: true,
    swims: true,
    target: 'strong',
    special: { label: 'Plomb', detail: 'Ignore l’armure et fait +50 % aux boss.' },
    branch: { label: 'Mitraille', detail: 'Tire deux fois plus vite.', mul: { rate: 0.5 } },
    skins: ['🦆', '🦢', '🐧'],
  },
  {
    id: 'hive',
    unlock: 12,
    icon: '🐝',
    label: 'Ruche',
    detail: 'Les abeilles piquent : un poison qui s’accumule, même sur les blindés.',
    color: '#ffd23f',
    cost: [130, 100, 160, 260],
    poison: [6, 10, 16, 26],
    stacks: [3, 3, 4, 5],
    rate: [1, 0.95, 0.9, 0.8],
    range: [2.2, 2.3, 2.5, 2.7],
    air: true,
    special: { label: 'Essaim', detail: 'Le poison saute sur un voisin quand sa cible tombe.' },
    branch: { label: 'Nid géant', detail: '+40 % de portée et 2 doses de poison de plus.', mul: { range: 1.4, stacks: 2 } },
    skins: ['🐝', '🪺', '🌻'],
  },
  {
    id: 'rooster',
    unlock: 15,
    icon: '🐓',
    label: 'Coq-sonneur',
    detail: 'Ne tire pas : les tours voisines tirent plus vite, et il démasque les serpents.',
    color: '#e8553d',
    cost: [140, 110, 170, 270],
    haste: [0.15, 0.2, 0.25, 0.35],
    range: [1.6, 1.6, 1.8, 2],
    air: false,
    special: { label: 'Réveil', detail: 'Démasque tout ce qui est caché à 3 cases.' },
    branch: { label: 'Cocorico', detail: 'Accélère ses voisines 60 % de plus.', mul: { haste: 1.6 } },
    skins: ['🐓', '🦚', '🦜'],
  },
  {
    id: 'turkey',
    unlock: 18,
    icon: '🦃',
    label: 'Dindon-mortier',
    detail: 'Bombarde de très loin une grosse zone, mais ne peut pas viser tout près.',
    color: '#a5683c',
    cost: [190, 150, 220, 360],
    dmg: [32, 52, 82, 130],
    rate: [3, 2.9, 2.8, 2.5],
    range: [3.6, 3.9, 4.2, 4.7],
    minRange: 1.3,
    splash: [1.2, 1.3, 1.4, 1.7],
    air: false,
    special: { label: 'Feu d’artifice', detail: 'Laisse un feu qui brûle 2 secondes.' },
    branch: { label: 'Pluie d’obus', detail: 'Tire 40 % plus souvent.', mul: { rate: 0.6 } },
    skins: ['🦃', '🎆', '🧨'],
  },
  {
    id: 'sun',
    unlock: 21,
    icon: '🌻',
    label: 'Tournesol',
    detail: 'Un rayon continu qui chauffe de plus en plus sur la même cible.',
    color: '#ffb000',
    cost: [200, 160, 240, 380],
    dmg: [12, 19, 30, 46],
    rate: [0.1, 0.1, 0.1, 0.1],
    range: [2.4, 2.5, 2.7, 2.9],
    ramp: [2, 2, 2.5, 4],
    air: true,
    special: { label: 'Plein soleil', detail: 'Le rayon chauffe jusqu’à ×5.' },
    branch: { label: 'Loupe', detail: '+35 % de portée et +30 % de dégâts.', mul: { range: 1.35, dmg: 1.3 } },
    skins: ['☀️', '🌞', '🔆'],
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
  { id: 'boar', icon: '🐗', label: 'Sanglier', hp: 170, speed: 0.6, bounty: 15, lives: 3, armor: 6, charge: true, detail: 'Très blindé, charge quand il est blessé.' },
  { id: 'bat', icon: '🦇', label: 'Chauve-souris', hp: 12, speed: 1.6, bounty: 2, lives: 1, flying: true, size: 0.55, detail: 'Vole en nuée.' },
  { id: 'snake', icon: '🐍', label: 'Serpent', hp: 48, speed: 1.1, bounty: 8, lives: 1, hidden: true, detail: 'Caché : seules les tours tout près, ou un Coq-sonneur, le voient.' },
  { id: 'raccoon', icon: '🦝', label: 'Raton voleur', hp: 42, speed: 1.4, bounty: 12, lives: 1, steal: 0.15, detail: 'S’il arrive au poulailler, il vole aussi 15 % de ton or.' },
  { id: 'turtle', icon: '🐢', label: 'Tortue', hp: 130, speed: 0.55, bounty: 12, lives: 2, shell: 0.5, detail: 'Sa carapace divise par deux les tirs simples : préfère les explosions, le poison et les rayons.' },
  { id: 'croc', icon: '🐊', label: 'Crocodile', hp: 150, speed: 0.7, bounty: 18, lives: 3, armor: 4, regen: 0.015, detail: 'Se soigne tout seul : il faut l’achever vite.' },
  { id: 'king', icon: '🦊', crown: true, label: 'Renard Roi', hp: 1100, speed: 0.5, bounty: 90, lives: 10, armor: 4, summon: 'rat', boss: true, detail: 'Appelle des rats.' },
  { id: 'eagle', icon: '🦅', crown: true, label: 'Aigle royal', hp: 1500, speed: 0.6, bounty: 120, lives: 10, flying: true, boss: true, detail: 'Un boss qui vole : garde des tours qui visent le ciel.' },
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
  { id: 'duck', icon: '🦆', label: 'Lunettes de tir', detail: 'Canard tireur : +12 % de dégâts', per: 0.12, max: 3, price: 3 },
  { id: 'hive', icon: '🐝', label: 'Reine des abeilles', detail: 'Ruche : +15 % de poison', per: 0.15, max: 3, price: 3 },
  { id: 'turkey', icon: '🦃', label: 'Poudre noire', detail: 'Dindon-mortier : +12 % de dégâts', per: 0.12, max: 3, price: 3 },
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

/* ---------- Cards: one to pick among three every few waves ---------- */

/**
 * `perk`: what it adds to the game's perks (see the engine). Cards with
 * `tower` exist once per tower (`{tower}` in their text is its name).
 */
export const CARDS = Object.freeze([
  { id: 'fury', icon: '💪', label: 'Rage', detail: '+15 % de dégâts pour toutes tes tours.', perk: { dmg: 0.15 } },
  { id: 'haste', icon: '⏩', label: 'Cadence', detail: 'Toutes tes tours tirent 12 % plus vite.', perk: { rate: 0.12 } },
  { id: 'reach', icon: '🔭', label: 'Longue-vue', detail: '+12 % de portée pour toutes tes tours.', perk: { range: 0.12 } },
  { id: 'purse', icon: '💰', label: 'Bourse', detail: '+150 pièces tout de suite.', perk: { gold: 150 } },
  { id: 'bank', icon: '🏦', label: 'Banquier', detail: 'Intérêts doublés (10 %, jusqu’à 40 pièces).', perk: { interest: 1 } },
  { id: 'eggs', icon: '🥚', label: 'Nid douillet', detail: '+3 œufs à protéger.', perk: { lives: 3 } },
  { id: 'bounty', icon: '🪙', label: 'Chasse à la prime', detail: '+20 % d’or par ennemi vaincu.', perk: { bounty: 0.2 } },
  { id: 'magic', icon: '🔮', label: 'Poule sorcière', detail: 'Sorts rechargés et 30 % moins d’attente.', perk: { spells: 0.3 } },
  { id: 'discount', icon: '🏷️', label: 'Soldes', detail: 'Tours et améliorations 15 % moins chères.', perk: { discount: 0.15 } },
  { id: 'mud', icon: '🟫', label: 'Boue', detail: 'Tous les ennemis vont 10 % moins vite.', perk: { mud: 0.1 } },
  { id: 'rust', icon: '🔩', label: 'Rouille', detail: '−3 d’armure pour tous les ennemis.', perk: { rust: 3 } },
  { id: 'crit', icon: '🎯', label: 'Coup de bec', detail: '10 % de chances de coup critique (×2).', perk: { crit: 0.1 } },
  { id: 'combo', icon: '🔥', label: 'Enchaînement', detail: 'Les combos rapportent le double.', perk: { combo: 1 } },
  { id: 'tower', tower: true, icon: '⭐', label: 'Spécialiste', detail: '{tower} : +35 % de dégâts et +10 % de portée.', perk: {} },
])

/* ---------- Challenges per map (beyond the stars) ---------- */

/** `check(result)`: result has lives, maxLives, maxTowers, spells, types (set of tower ids built). */
export const CHALLENGES = Object.freeze([
  { id: 'perfect', icon: '🛡️', label: 'Aucun œuf perdu' },
  { id: 'few', icon: '✋', label: 'Jamais plus de 6 tours', max: 6 },
  { id: 'nospell', icon: '🤐', label: 'Sans aucun sort' },
  { id: 'no-dog', icon: '🚫', label: 'Sans Chien de garde', without: 'dog' },
  { id: 'no-egg', icon: '🚫', label: 'Sans Lance-œufs', without: 'egg' },
  { id: 'no-corn', icon: '🚫', label: 'Sans Canon à maïs', without: 'corn' },
  { id: 'no-ice', icon: '🚫', label: 'Sans Poule des glaces', without: 'ice' },
])
/** Medals for each challenge done. */
export const CHALLENGE_MEDALS = 2

/** Tower looks: look n opens at SKIN_STARS[n] stars in all. */
export const SKIN_STARS = Object.freeze([0, 8, 18])

/** The daily challenge's streak: extra medals per day in a row (from the second), up to this many. */
export const STREAK_MAX = 5

/**
 * The farm's layout (Ferme → 🛠️ Aménager), Clash-of-Clans style: buildings
 * moved tile by tile, paths drawn, decorations bought with eggs and placed.
 * Decorations are only for the eye: they stay when moving house.
 */
export const FARM_SIZE = 10
/** Bigger land, bought with feathers once enough trophies are won. */
export const FARM_SIZES = Object.freeze([
  { size: 10 },
  { size: 12, trophies: 40, feathers: 15 },
  { size: 14, trophies: 80, feathers: 40 },
])
/** The henhouse stands in the back corner, on these tiles (x < 3 and y < 3). */
export const HENHOUSE = 3
export const MAX_DECOS = 40
/** Each copy of a decoration costs this much more than the one before. */
export const DECO_GROWTH = 1.5

/** Where the buildings go until the player moves them (in buying order). */
export const DEFAULT_SPOTS = Object.freeze([
  [5, 0], [0, 5], [6, 1], [1, 6], [7, 0], [0, 7], [5, 2], [2, 5], [8, 1], [1, 8], [3, 1], [1, 3], [6, 3],
  [3, 6], [9, 0], [0, 9], [7, 2], [2, 7], [8, 3], [3, 8], [6, 6], [5, 7], [7, 5], [9, 2], [2, 9],
])

/** The paths of a farm no one has touched: a cross from the henhouse. */
export const defaultPath = (x, y) => (x === 4 || y === 4) && !(x < HENHOUSE && y < HENHOUSE)

/** `need`: trophies to unlock it, when it has one. */
export const DECOS = Object.freeze([
  { id: 'flowers', icon: '🌷', label: 'Massif de fleurs', cost: 300 },
  { id: 'bush', icon: '🌿', label: 'Buisson', cost: 800 },
  { id: 'tree', icon: '🌳', label: 'Arbre', cost: 3000 },
  { id: 'fence', icon: '🪵', label: 'Bout de clôture', cost: 1500, fox: 1 },
  { id: 'hay', icon: '🌾', label: 'Botte de foin', cost: 6000 },
  { id: 'bench', icon: '🪑', label: 'Banc', cost: 20000 },
  { id: 'lamp', icon: '🏮', label: 'Lanterne', cost: 60000, fox: 2 },
  { id: 'pumpkins', icon: '🎃', label: 'Carré de citrouilles', cost: 200000 },
  { id: 'well', icon: '🪣', label: 'Puits', cost: 1e6 },
  { id: 'pond', icon: '💧', label: 'Mare aux canards', cost: 5e6 },
  { id: 'scarecrow', icon: '🧑‍🌾', label: 'Épouvantail', cost: 3e7, fox: 4 },
  { id: 'fountain', icon: '⛲', label: 'Fontaine', cost: 2e8 },
  // Seasonal: for sale only in their months, kept for ever.
  { id: 'xmas-tree', icon: '🎄', label: 'Sapin de Noël', cost: 5000, season: 'xmas' },
  { id: 'snowman', icon: '⛄', label: 'Bonhomme de neige', cost: 20000, season: 'xmas' },
  { id: 'xmas-lights', icon: '✨', label: 'Guirlande lumineuse', cost: 50000, season: 'xmas', fox: 2 },
  { id: 'big-gift', icon: '🎁', label: 'Cadeau géant', cost: 1e6, season: 'xmas' },
  { id: 'jack', icon: '🎃', label: 'Citrouille-lanterne', cost: 40000, season: 'halloween', fox: 2 },
  { id: 'cauldron', icon: '🧪', label: 'Chaudron de sorcière', cost: 5e5, season: 'halloween' },
  { id: 'ghost', icon: '👻', label: 'Fantôme du verger', cost: 5e6, season: 'halloween', fox: 3 },
  { id: 'easter-egg', icon: '🥚', label: 'Œuf de Pâques géant', cost: 30000, season: 'easter' },
  { id: 'bunny', icon: '🐰', label: 'Lapin en chocolat', cost: 3e5, season: 'easter' },
  { id: 'parasol', icon: '⛱️', label: 'Parasol', cost: 20000, season: 'summer' },
  { id: 'pool', icon: '🏊', label: 'Piscine gonflable', cost: 2e6, season: 'summer' },
  // Won at the weekly contest of the most beautiful farm (top 3), never sold.
  { id: 'contest-1', icon: '🥇', label: 'Coupe d’or du concours', cost: 0, contest: 1 },
  { id: 'contest-2', icon: '🥈', label: 'Coupe d’argent du concours', cost: 0, contest: 2 },
  { id: 'contest-3', icon: '🥉', label: 'Coupe de bronze du concours', cost: 0, contest: 3 },
  { id: 'carousel', icon: '🎠', label: 'Manège', cost: 5e9, need: 30 },
  { id: 'statue', icon: '🗿', label: 'Statue du Fermier', cost: 1e11, need: 50 },
  { id: 'golden-hen', icon: '🏆', label: 'Poule d’or géante', cost: 1e13, need: 80 },
  // Sold in a world's currency (`world`), once that world is open.
  { id: 'palm', icon: '🌴', label: 'Palmier', cost: 5e5, world: 'island' },
  { id: 'big-shell', icon: '🐚', label: 'Coquillage géant', cost: 5e8, world: 'island' },
  { id: 'igloo', icon: '🛖', label: 'Igloo', cost: 4e6, world: 'pole', fox: 2 },
  { id: 'ice-statue', icon: '🧊', label: 'Sculpture de glace', cost: 4e9, world: 'pole' },
  { id: 'cactus', icon: '🌵', label: 'Cactus', cost: 3e7, world: 'desert', fox: 2 },
  { id: 'camel', icon: '🐪', label: 'Chameau', cost: 3e10, world: 'desert' },
  { id: 'robot-guard', icon: '🤖', label: 'Robot gardien', cost: 2.5e8, world: 'city', fox: 4 },
  { id: 'antenna', icon: '📡', label: 'Antenne', cost: 2.5e11, world: 'city' },
  { id: 'mini-planet', icon: '🪐', label: 'Mini-planète', cost: 2e9, world: 'nebula' },
  { id: 'telescope', icon: '🔭', label: 'Télescope', cost: 2e12, world: 'nebula' },
  { id: 'dream-cloud', icon: '☁️', label: 'Nuage douillet', cost: 1.6e10, world: 'dream' },
  { id: 'moon-lamp', icon: '🌙', label: 'Lampe-lune', cost: 1.6e13, world: 'dream', fox: 3 },
  // A world's monument: its last milestone (never sold).
  { id: 'monument-island', icon: '🗿', label: 'Monument de l’Île', cost: 0, monument: 'island' },
  { id: 'monument-pole', icon: '🏔️', label: 'Monument du Pôle', cost: 0, monument: 'pole' },
  { id: 'monument-desert', icon: '🏛️', label: 'Monument du Désert', cost: 0, monument: 'desert' },
  { id: 'monument-city', icon: '🗼', label: 'Monument de la Cité', cost: 0, monument: 'city' },
  { id: 'monument-nebula', icon: '🌠', label: 'Monument de la Nébuleuse', cost: 0, monument: 'nebula' },
  { id: 'monument-dream', icon: '🏰', label: 'Monument des Songes', cost: 0, monument: 'dream' },
  // A world boss's trophy (never sold).
  { id: 'trophy-island', icon: '🦀', label: 'Trophée du Crabe géant', cost: 0, boss: 'island', fox: 2 },
  { id: 'trophy-pole', icon: '🦣', label: 'Trophée du Mammouth', cost: 0, boss: 'pole', fox: 2 },
  { id: 'trophy-desert', icon: '🦂', label: 'Trophée du Scorpion d’or', cost: 0, boss: 'desert', fox: 2 },
  { id: 'trophy-city', icon: '🦾', label: 'Trophée du Méga-robot', cost: 0, boss: 'city', fox: 2 },
  { id: 'trophy-nebula', icon: '👾', label: 'Trophée de l’Envahisseur', cost: 0, boss: 'nebula', fox: 2 },
  { id: 'trophy-dream', icon: '🐉', label: 'Trophée du Dragon des songes', cost: 0, boss: 'dream', fox: 2 },
])

/** When seasonal decorations are for sale (months, 1-12). */
export const SEASONS = Object.freeze({
  xmas: { label: 'Noël', months: [12, 1] },
  halloween: { label: 'Halloween', months: [10] },
  easter: { label: 'Pâques', months: [4] },
  summer: { label: 'L’été', months: [7, 8] },
})

/**
 * The night fox: now and then at night a fox prowls. Each decoration with a
 * `fox` value scares it a little; FOX.guard points scare it for sure. A tap
 * on it chases it away too. If it gets in, it takes `steal` of the eggs (at
 * most `maxMinutes` of production).
 */
export const FOX = Object.freeze({ every: { min: 15 * 60, max: 35 * 60 }, stays: 14, guard: 8, steal: 0.03, maxMinutes: 20 })

/** Hens at work: a special hen posted next to a building boosts it; more when it is her trade. */
export const JOB = Object.freeze({ near: 0.1, trade: 0.3 })

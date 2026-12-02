/**
 * The farm's layout (Ferme → 🛠️ Aménager), Clash-of-Clans style: buildings
 * moved tile by tile, paths drawn, decorations bought with eggs and placed.
 * Decorations are only for the eye: they stay when moving house.
 */
export const FARM_SIZE = 10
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
  { id: 'fence', icon: '🪵', label: 'Bout de clôture', cost: 1500 },
  { id: 'hay', icon: '🌾', label: 'Botte de foin', cost: 6000 },
  { id: 'bench', icon: '🪑', label: 'Banc', cost: 20000 },
  { id: 'lamp', icon: '🏮', label: 'Lanterne', cost: 60000 },
  { id: 'pumpkins', icon: '🎃', label: 'Carré de citrouilles', cost: 200000 },
  { id: 'well', icon: '🪣', label: 'Puits', cost: 1e6 },
  { id: 'pond', icon: '💧', label: 'Mare aux canards', cost: 5e6 },
  { id: 'scarecrow', icon: '🧑‍🌾', label: 'Épouvantail', cost: 3e7 },
  { id: 'fountain', icon: '⛲', label: 'Fontaine', cost: 2e8 },
  { id: 'carousel', icon: '🎠', label: 'Manège', cost: 5e9, need: 30 },
  { id: 'statue', icon: '🗿', label: 'Statue du Fermier', cost: 1e11, need: 50 },
  { id: 'golden-hen', icon: '🏆', label: 'Poule d’or géante', cost: 1e13, need: 80 },
])

/**
 * The vegetable garden (Cookie Clicker style): seeds planted on PLOTS grow in
 * real time; a ripe plant gives its bonus until it withers (`life` hours) or
 * is picked. Two ripe plants next to an empty plot may cross into a hybrid
 * sprout there (MUTATION_CHANCE a minute): that is how new seeds are found.
 * A seed costs `cost` seconds of production (at least SEED_FLOOR eggs).
 */
export const GARDEN_SIDE = 4
export const SEED_FLOOR = 200
export const MUTATION_CHANCE = 0.04
/** Picking a ripe plant gives back this many times its seed. */
export const PICK_RETURN = 3

export const PLANTS = Object.freeze([
  { id: 'wheat', icon: '🌾', label: 'Blé', grow: 10, life: 4, cost: 60, effect: { prod: 0.01 }, detail: '+1 % de production' },
  { id: 'carrot', icon: '🥕', label: 'Carotte', grow: 20, life: 4, cost: 120, effect: { golden: 0.02 }, detail: '+2 % d’œufs dorés' },
  { id: 'sunflower', icon: '🌻', label: 'Tournesol', grow: 30, life: 6, cost: 180, effect: { tap: 0.04 }, detail: '+4 % par toucher' },
  { id: 'clover', icon: '☘️', label: 'Trèfle', grow: 45, life: 8, cost: 240, effect: { offline: 0.02 }, detail: '+2 % hors ligne' },
  { id: 'corn', icon: '🌽', label: 'Maïs doré', grow: 40, life: 6, cost: 600, parents: ['wheat', 'carrot'], effect: { prod: 0.03 }, detail: '+3 % de production' },
  { id: 'pumpkin', icon: '🎃', label: 'Potiron', grow: 60, life: 6, cost: 900, parents: ['carrot', 'sunflower'], effect: { golden: 0.05 }, detail: '+5 % d’œufs dorés' },
  { id: 'tulip', icon: '🌷', label: 'Tulipe festive', grow: 60, life: 8, cost: 900, parents: ['sunflower', 'clover'], effect: { frenzy: 2 }, detail: '+2 s de frénésie' },
  { id: 'mushroom', icon: '🍄', label: 'Champignon', grow: 90, life: 10, cost: 1200, parents: ['wheat', 'clover'], effect: { hatch: 0.02 }, detail: '−2 % couveuse' },
  { id: 'golden-corn', icon: '🌟', label: 'Épi d’or', grow: 120, life: 8, cost: 3600, parents: ['corn', 'pumpkin'], effect: { prod: 0.08 }, detail: '+8 % de production', rare: true },
  { id: 'crystal-rose', icon: '💎', label: 'Rose de cristal', grow: 150, life: 8, cost: 4800, parents: ['tulip', 'mushroom'], effect: { golden: 0.12 }, detail: '+12 % d’œufs dorés', rare: true },
  { id: 'egg-tree', icon: '🌳', label: 'Arbre à œufs', grow: 240, life: 12, cost: 12000, parents: ['golden-corn', 'crystal-rose'], effect: { prod: 0.2 }, detail: '+20 % de production', rare: true },
])
export const BASE_SEEDS = Object.freeze(['wheat', 'carrot', 'sunflower', 'clover'])

/**
 * The egg exchange (« Bourse »): four goods whose price, in seconds of the
 * farm's production, moves every STOCK_SLOT minutes — the same curve for
 * every player. Buy low, sell high; at most STOCK_MAX of each good.
 */
export const STOCK_SLOT = 10
export const STOCK_MAX = 20
export const STOCKS = Object.freeze([
  { id: 'corn', icon: '🌽', label: 'Maïs', base: 60, swing: 0.35 },
  { id: 'milk', icon: '🥛', label: 'Lait', base: 120, swing: 0.5 },
  { id: 'wool', icon: '🧶', label: 'Laine', base: 240, swing: 0.6 },
  { id: 'truffle', icon: '🍄', label: 'Truffe', base: 600, swing: 0.9 },
])

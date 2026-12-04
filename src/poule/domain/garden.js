import { BASE_SEEDS, GARDEN_SIDE, MUTATION_CHANCE, PICK_RETURN, PLANTS, SEED_FLOOR, STOCK_MAX, STOCK_SLOT, STOCKS } from '../config/garden.js'

const PLANT = new Map(PLANTS.map((p) => [p.id, p]))
const STOCK = new Map(STOCKS.map((s) => [s.id, s]))
const PLOTS = GARDEN_SIDE * GARDEN_SIDE
const MIN = 60_000

export const freshGarden = () => ({ plots: Array(PLOTS).fill(null), known: [...BASE_SEEDS], step: 0 })
export const gardenOf = (coop) => coop.garden ?? freshGarden()

/** A plot's state at `now`: empty, growing (with its progress 0-1), ripe or withered. */
export function plotState(plot, now) {
  if (!plot) return { stage: 'empty' }
  const plant = PLANT.get(plot.p)
  const ripeAt = plot.t + plant.grow * MIN
  if (now < ripeAt) return { stage: 'growing', plant, progress: (now - plot.t) / (plant.grow * MIN), ripeAt }
  if (now < ripeAt + plant.life * 3_600_000) return { stage: 'ripe', plant, until: ripeAt + plant.life * 3_600_000 }
  return { stage: 'withered', plant }
}

/** What the ripe plants add, for a key (prod, golden, tap, offline, frenzy, hatch). */
export function gardenEffect(coop, key, now) {
  const garden = coop.garden
  if (!garden) return 0
  let total = 0
  for (const plot of garden.plots) {
    const state = plotState(plot, now)
    if (state.stage === 'ripe') total += state.plant.effect[key] ?? 0
  }
  return total
}

export const seedCost = (id, pps) => Math.ceil(Math.max(SEED_FLOOR, (PLANT.get(id)?.cost ?? 0) * pps))

/** Plants a known seed on an empty (or withered) plot. */
export function plant(coop, index, id, now, pps) {
  const garden = gardenOf(coop)
  if (!PLANT.has(id) || !garden.known.includes(id) || index < 0 || index >= PLOTS) return null
  const stage = plotState(garden.plots[index], now).stage
  if (stage !== 'empty' && stage !== 'withered') return null
  const cost = seedCost(id, pps)
  if (coop.eggs < cost) return null
  const plots = garden.plots.map((p, i) => (i === index ? { p: id, t: now } : p))
  return { ...coop, eggs: coop.eggs - cost, garden: { ...garden, plots } }
}

/** Picks a ripe plant (eggs back) or clears a withered one. Returns { coop, eggs }. */
export function pick(coop, index, now, pps) {
  const garden = gardenOf(coop)
  const state = plotState(garden.plots[index], now)
  if (state.stage !== 'ripe' && state.stage !== 'withered') return null
  const eggs = state.stage === 'ripe' ? seedCost(state.plant.id, pps) * PICK_RETURN : 0
  const plots = garden.plots.map((p, i) => (i === index ? null : p))
  return { coop: { ...coop, eggs: coop.eggs + eggs, total: coop.total + eggs, lifetime: coop.lifetime + eggs, garden: { ...garden, plots } }, eggs }
}

const neighbours = (index) => {
  const x = index % GARDEN_SIDE
  const y = Math.floor(index / GARDEN_SIDE)
  const out = []
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++) {
      if (!dx && !dy) continue
      const nx = x + dx
      const ny = y + dy
      if (nx >= 0 && ny >= 0 && nx < GARDEN_SIDE && ny < GARDEN_SIDE) out.push(ny * GARDEN_SIDE + nx)
    }
  return out
}

/**
 * Lets the minutes since the last step pass (at most 60): each minute every
 * empty plot next to two ripe parents may get a hybrid sprout. Returns
 * { coop, found } (found: hybrids seen for the first time).
 */
export function gardenStep(coop, now, rng) {
  const garden = coop.garden
  if (!garden) return { coop, found: [] }
  const minutes = Math.min(60, Math.floor((now - (garden.step || now)) / MIN))
  if (minutes < 1 && garden.step) return { coop, found: [] }
  let plots = garden.plots
  let known = garden.known
  const found = []
  for (let m = 0; m < minutes; m++) {
    plots.forEach((plot, index) => {
      const stage = plotState(plot, now).stage
      if (stage !== 'empty' && stage !== 'withered') return
      const ripe = new Set(neighbours(index).map((n) => plotState(plots[n], now)).filter((s) => s.stage === 'ripe').map((s) => s.plant.id))
      for (const hybrid of PLANTS.filter((p) => p.parents && p.parents.every((id) => ripe.has(id)))) {
        if (rng() < MUTATION_CHANCE) {
          plots = plots.map((p, i) => (i === index ? { p: hybrid.id, t: now } : p))
          if (!known.includes(hybrid.id)) {
            known = [...known, hybrid.id]
            found.push(hybrid)
          }
          break
        }
      }
    })
  }
  return { coop: { ...coop, garden: { plots, known, step: garden.step && minutes < 1 ? garden.step : now } }, found }
}

/** Is this a garden a save may hold? */
export function validGarden(garden) {
  if (garden == null) return true
  if (typeof garden !== 'object' || !Array.isArray(garden.plots) || garden.plots.length !== PLOTS) return false
  if (!Array.isArray(garden.known) || !garden.known.every((id) => PLANT.has(id)) || !Number.isFinite(garden.step)) return false
  return garden.plots.every((p) => p === null || (typeof p === 'object' && PLANT.has(p.p) && Number.isFinite(p.t) && garden.known.includes(p.p)))
}

/* ---------- The egg exchange ---------- */

const slotOf = (now) => Math.floor(now / (STOCK_SLOT * MIN))
const hash = (n) => {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

/** A good's price in seconds of production at `now` (the same for everyone). */
export function stockPrice(id, now) {
  const good = STOCK.get(id)
  const slot = slotOf(now)
  const seed = [...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7)
  const wave = Math.sin(slot / 9 + seed) * 0.6 + Math.sin(slot / 23 + seed * 2) * 0.4
  const noise = (hash(slot * 131 + seed) - 0.5) * 0.8
  return good.base * Math.exp(good.swing * (wave + noise) * 0.9)
}

/** The last `n` prices of a good, oldest first (for the chart). */
export const stockHistory = (id, now, n = 24) => Array.from({ length: n }, (_, i) => stockPrice(id, now - (n - 1 - i) * STOCK_SLOT * MIN))

export const holding = (coop, id) => coop.stocks?.[id] ?? { n: 0, paid: 0 }

export function buyStock(coop, id, qty, now, pps) {
  if (!STOCK.has(id) || qty < 1 || pps <= 0) return null
  const held = holding(coop, id)
  const n = Math.min(qty, STOCK_MAX - held.n)
  const cost = Math.ceil(stockPrice(id, now) * pps * n)
  if (n < 1 || coop.eggs < cost) return null
  // The farm's laying at purchase is kept (averaged): only the price moving makes a gain.
  const rate = ((held.rate ?? pps) * held.n + pps * n) / (held.n + n)
  return { ...coop, eggs: coop.eggs - cost, stocks: { ...coop.stocks, [id]: { n: held.n + n, paid: held.paid + cost, rate } } }
}

export function sellStock(coop, id, qty, now, pps) {
  const held = holding(coop, id)
  const n = Math.min(qty, held.n)
  if (n < 1) return null
  const eggs = Math.floor(stockPrice(id, now) * (held.rate ?? pps) * n)
  const paid = held.n ? (held.paid * (held.n - n)) / held.n : 0
  const stocks = { ...coop.stocks, [id]: { n: held.n - n, paid, rate: held.rate ?? pps } }
  if (!stocks[id].n) delete stocks[id]
  return { coop: { ...coop, eggs: coop.eggs + eggs, stocks }, eggs }
}

export function validStocks(stocks) {
  if (typeof stocks !== 'object' || stocks === null || Array.isArray(stocks)) return false
  return Object.entries(stocks).every(([id, h]) => STOCK.has(id) && h && Number.isInteger(h.n) && h.n >= 1 && h.n <= STOCK_MAX && Number.isFinite(h.paid) && h.paid >= 0 && (h.rate === undefined || (Number.isFinite(h.rate) && h.rate >= 0)))
}

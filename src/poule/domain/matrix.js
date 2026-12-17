/**
 * La pilule (config/matrix.js): the egg after the Apothéose, the choice,
 * the red run's glitch stages and the wand. Pure rules; the reset itself
 * needs a fresh coop and lives in domain/coop.js (takeRedPill).
 */
import { BLUE_REGRET, CREATION, EGG_DELAY, STAGES } from '../config/matrix.js'

export const matrixOf = (coop) => coop?.matrix ?? null

/** The cracked egg is in the farm: some time after the Apothéose, until a pill is taken. */
export const eggShown = (coop, now) => Boolean(coop?.apexAt) && now >= coop.apexAt + EGG_DELAY && !matrixOf(coop)?.choice

/** After the blue pill, the red one can still be taken, once, for a while. */
export const regretOpen = (coop, now) => {
  const m = matrixOf(coop)
  return m?.choice === 'blue' && !m.regret && now < m.at + BLUE_REGRET
}

/** The red pill can be taken now (from the egg, or by changing one's mind). */
export const redOpen = (coop, now) => eggShown(coop, now) || regretOpen(coop, now)

export function takeBluePill(coop, now) {
  if (!eggShown(coop, now)) return null
  const skins = coop.skins.includes('salon') ? coop.skins : [...coop.skins, 'salon']
  return { ...coop, skins, matrix: { choice: 'blue', at: now, regret: false, start: 0, memory: null, wand: 0, created: false } }
}

/** The red run's glitch stage: how many stages its eggs have passed (0 before the first, none once the wand is held). */
export function stageOf(coop) {
  const m = matrixOf(coop)
  if (m?.choice !== 'red' || m.wand) return 0
  return STAGES.filter((s) => coop.lifetime >= s.at).length
}

/** The farm before the red pill, frozen: enough to draw it again and tell its story. */
export function snapshot(coop, now) {
  return {
    at: now,
    lifetime: coop.lifetime,
    moves: coop.moves,
    played: coop.played,
    taps: coop.taps,
    golden: coop.golden,
    trophies: coop.trophies.length,
    platinum: coop.platinum?.length ?? 0,
    legendAt: coop.legendAt,
    apexAt: coop.apexAt,
    cosmic: coop.cosmic,
    hens: Object.keys(coop.hens),
    equipped: coop.equipped,
    buildings: coop.buildings,
    farm: coop.farm ?? null,
    decor: coop.skin.decor,
  }
}

/** The end of the red run: the wand, and the farm recompiled in the Matrix's colours. */
export function grantWand(coop, now) {
  const m = matrixOf(coop)
  if (m?.choice !== 'red' || m.wand || stageOf(coop) < STAGES.length) return null
  const skins = coop.skins.includes('matrix') ? coop.skins : [...coop.skins, 'matrix']
  return { ...coop, skins, skin: { ...coop.skin, decor: 'matrix' }, matrix: { ...m, wand: now } }
}

/** A wand holder's creation, as sent to Théo: checked against config/matrix.js. */
export function creationOf({ name, emoji, color, bonus, motto }) {
  const clean = (s, max) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
  const entry = { name: clean(name, CREATION.name), emoji, color, bonus, motto: clean(motto, CREATION.motto) }
  if (entry.name.length < 2 || !CREATION.emojis.includes(emoji) || !CREATION.colors.includes(color)) return null
  if (!CREATION.bonuses.some((b) => b.id === bonus)) return null
  return entry
}

export function validMatrix(m) {
  if (m === null || m === undefined) return true
  const isMap = (x) => Boolean(x) && typeof x === 'object' && !Array.isArray(x)
  const num = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0
  if (!isMap(m) || !['blue', 'red'].includes(m.choice)) return false
  if (!num(m.at) || !num(m.start) || !num(m.wand) || typeof m.regret !== 'boolean' || typeof m.created !== 'boolean') return false
  if (m.memory !== null && (!isMap(m.memory) || !num(m.memory.lifetime) || !Array.isArray(m.memory.hens))) return false
  return true
}

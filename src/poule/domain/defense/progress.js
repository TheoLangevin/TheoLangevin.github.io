import { DAILY_HARD, DAILY_WAVES, FARM_REWARDS, MAPS, MAX_WAVE, MEDALS, STARS_PER_MAP, TECH, TOWERS, TWISTS } from '../../config/defense.js'
import { addBoost, dayOf, weekOf } from '../coop.js'
import { hashOf } from './engine.js'

/**
 * What « Défends la ferme » keeps between games, inside the coop's save
 * (`coop.defense`): stars per map, best endless wave per map, medals and the
 * workshop's levels, the daily challenge and the week's endless best.
 */

export const freshDefense = () => ({
  stars: {},
  best: {},
  medals: 0,
  tech: {},
  daily: { day: '', done: false },
  week: { id: '', best: 0 },
  played: 0,
  kills: 0,
})

const MAP_IDS = new Set(MAPS.map((m) => m.id))
const TECH_BY = new Map(TECH.map((t) => [t.id, t]))

export function validDefense(d) {
  const isMap = (m) => Boolean(m) && typeof m === 'object' && !Array.isArray(m)
  const int = (n, max = 1e9) => Number.isInteger(n) && n >= 0 && n <= max
  if (!isMap(d)) return false
  if (!isMap(d.stars) || !Object.entries(d.stars).every(([k, n]) => MAP_IDS.has(k) && int(n, STARS_PER_MAP))) return false
  if (!isMap(d.best) || !Object.entries(d.best).every(([k, n]) => MAP_IDS.has(k) && int(n, MAX_WAVE))) return false
  if (!isMap(d.tech) || !Object.entries(d.tech).every(([k, n]) => TECH_BY.has(k) && int(n, TECH_BY.get(k).max))) return false
  if (!int(d.medals) || !int(d.played) || !int(d.kills)) return false
  if (!isMap(d.daily) || typeof d.daily.day !== 'string' || d.daily.day.length > 10 || typeof d.daily.done !== 'boolean') return false
  if (!isMap(d.week) || typeof d.week.id !== 'string' || d.week.id.length > 10 || !int(d.week.best, MAX_WAVE)) return false
  return true
}

export const defenseOf = (coop) => coop.defense ?? freshDefense()

/** A map opens once the one before has at least a star. */
export const mapOpen = (coop, index) => index === 0 || (defenseOf(coop).stars[MAPS[index - 1].id] ?? 0) > 0
export const totalStars = (coop) => Object.values(defenseOf(coop).stars).reduce((a, n) => a + n, 0)

/** The towers a player may build: each opens at a number of stars. */
export const towersOpen = (coop) => TOWERS.filter((t) => totalStars(coop) >= (t.unlock ?? 0)).map((t) => t.id)
/** The next tower to open, and the stars it needs (null when all are open). */
export const nextTower = (coop) => TOWERS.filter((t) => totalStars(coop) < (t.unlock ?? 0)).sort((a, b) => a.unlock - b.unlock)[0] ?? null

/** The day's challenge: a map and a twist, the same for everyone. */
export function dailyOf(now) {
  const day = dayOf(now)
  const h = hashOf(`defense:${day}`)
  const map = MAPS[h % MAPS.length]
  // Gentler than the campaign: anyone can try it, whatever their workshop.
  return { day, map: { ...map, hard: 1 + (map.hard - 1) * DAILY_HARD }, twist: TWISTS[(h >>> 8) % TWISTS.length], waves: DAILY_WAVES, seed: h }
}
export const dailyDone = (coop, now) => defenseOf(coop).daily.day === dayOf(now) && defenseOf(coop).daily.done

/** The week's endless map (the board's), the same for everyone; open once the first map has a star. */
export function defenseWeek(now) {
  const id = weekOf(now)
  return { id, map: MAPS[hashOf(`defense-week:${id}`) % MAPS.length] }
}
export const endlessOpen = (coop) => (defenseOf(coop).stars[MAPS[0].id] ?? 0) > 0
export const weekBest = (coop, now) => (defenseOf(coop).week.id === weekOf(now) ? defenseOf(coop).week.best : 0)

/* ---------- The workshop ---------- */

export const techLevel = (coop, id) => defenseOf(coop).tech[id] ?? 0
export const techCost = (coop, id) => {
  const t = TECH_BY.get(id)
  const level = techLevel(coop, id)
  return level >= t.max ? null : (level + 1) * t.price
}
export function buyTech(coop, id) {
  const cost = TECH_BY.has(id) ? techCost(coop, id) : null
  const d = defenseOf(coop)
  if (cost == null || d.medals < cost) return null
  return { ...coop, defense: { ...d, medals: d.medals - cost, tech: { ...d.tech, [id]: techLevel(coop, id) + 1 } } }
}

/* ---------- A game's end ---------- */

function payFarm(coop, reward, gains) {
  let next = coop
  if (reward.tickets) {
    next = { ...next, tickets: next.tickets + reward.tickets }
    gains.tickets += reward.tickets
  }
  for (const [id, n] of Object.entries(reward.boosts ?? {})) {
    next = addBoost(next, id, n)
    gains.boosts.push(id)
  }
  return next
}

/**
 * Records a game: { mode: 'map' | 'endless' | 'daily', map (id), won,
 * stars, waves (cleared), kills }. Returns { coop, gains }, gains telling
 * what was earned: { medals, grain, tickets, boosts, newStars, firstWin,
 * newBest, daily }.
 */
export function finishGame(coop, result, now) {
  const d = defenseOf(coop)
  const gains = { medals: 0, grain: 0, tickets: 0, boosts: [], newStars: 0, firstWin: false, newBest: false, daily: false }
  const waves = Math.min(MAX_WAVE, Math.max(0, Math.floor(result.waves ?? 0)))
  let defense = { ...d, played: d.played + 1, kills: Math.min(1e9, d.kills + Math.max(0, Math.floor(result.kills ?? 0))) }
  let next = coop
  if (!MAP_IDS.has(result.map)) return { coop: { ...coop, defense }, gains }

  if (result.mode === 'map' && result.won) {
    const old = d.stars[result.map] ?? 0
    const stars = Math.max(1, Math.min(STARS_PER_MAP, result.stars ?? 1))
    gains.newStars = Math.max(0, stars - old)
    gains.firstWin = old === 0
    gains.medals += gains.newStars * MEDALS.star + (gains.firstWin ? MEDALS.win : 0)
    gains.grain += gains.newStars * FARM_REWARDS.starGrain
    defense = { ...defense, stars: { ...defense.stars, [result.map]: Math.max(old, stars) } }
    if (gains.firstWin) next = payFarm(next, FARM_REWARDS.win, gains)
  }

  if (result.mode === 'endless') {
    const old = d.best[result.map] ?? 0
    if (waves > old) {
      gains.newBest = true
      gains.medals += (Math.floor(waves / 5) - Math.floor(old / 5)) * MEDALS.endless5
      const tens = Math.floor(waves / 10) - Math.floor(old / 10)
      for (let i = 0; i < tens; i++) next = payFarm(next, FARM_REWARDS.endless10, gains)
      defense = { ...defense, best: { ...defense.best, [result.map]: waves } }
    }
    const week = defenseWeek(now)
    if (week.map.id === result.map) {
      const best = d.week.id === week.id ? d.week.best : 0
      defense = { ...defense, week: { id: week.id, best: Math.max(best, waves) } }
    }
  }

  if (result.mode === 'daily' && result.won && !dailyDone(coop, now)) {
    gains.daily = true
    gains.medals += MEDALS.daily
    next = payFarm(next, FARM_REWARDS.daily, gains)
    defense = { ...defense, daily: { day: dayOf(now), done: true } }
  }

  defense = { ...defense, medals: defense.medals + gains.medals }
  return { coop: { ...next, grain: next.grain + gains.grain, defense }, gains }
}

/** The player's line on the week's endless board, or null. */
export function defenseEntry(coop, pseudo, now) {
  const best = coop ? weekBest(coop, now) : 0
  return best > 0 ? { week: weekOf(now), pseudo, wave: best } : null
}

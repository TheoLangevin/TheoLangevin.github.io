import {
  CHALLENGE_MEDALS,
  CHALLENGES,
  DAILY_HARD,
  DAILY_WAVES,
  FARM_REWARDS,
  MAPS,
  MAX_WAVE,
  MEDALS,
  SKIN_STARS,
  STARS_PER_MAP,
  STREAK_MAX,
  TECH,
  TOWERS,
  TWISTS,
} from '../../config/defense.js'
import { addBoost, dayOf, weekOf } from '../coop.js'
import { hashOf } from './engine.js'

/**
 * What « Défends la ferme » keeps between games, inside the coop's save
 * (`coop.defense`): stars per map, best endless wave per map, medals and the
 * workshop's levels, the daily challenge and the week's endless best, each
 * map's challenges done, the towers' looks and the daily streak.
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
  challenges: {},
  skins: {},
  streak: { day: '', n: 0 },
})

const MAP_IDS = new Set(MAPS.map((m) => m.id))
const TECH_BY = new Map(TECH.map((t) => [t.id, t]))
const TOWER_BY = new Map(TOWERS.map((t) => [t.id, t]))
const CHALLENGE_IDS = new Set(CHALLENGES.map((c) => c.id))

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
  // Later fields: absent in older saves.
  if (d.challenges !== undefined) {
    const ok = (k, list) => MAP_IDS.has(k) && Array.isArray(list) && list.length <= CHALLENGES.length && list.every((id) => CHALLENGE_IDS.has(id))
    if (!isMap(d.challenges) || !Object.entries(d.challenges).every(([k, list]) => ok(k, list))) return false
  }
  if (d.skins !== undefined && (!isMap(d.skins) || !Object.entries(d.skins).every(([k, n]) => TOWER_BY.has(k) && int(n, TOWER_BY.get(k).skins.length - 1)))) return false
  if (d.streak !== undefined && (!isMap(d.streak) || typeof d.streak.day !== 'string' || d.streak.day.length > 10 || !int(d.streak.n, 10000))) return false
  return true
}

export const defenseOf = (coop) => ({ ...freshDefense(), ...(coop.defense ?? {}) })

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

/* ---------- Challenges, looks and the daily streak ---------- */

/** A map's three challenges: no egg lost, few towers, and one that changes from map to map. */
export function challengesOf(mapId) {
  const i = Math.max(0, MAPS.findIndex((m) => m.id === mapId))
  const third = ['nospell', 'no-dog', 'no-egg', 'no-corn', 'no-ice'][i % 5]
  return ['perfect', 'few', third].map((id) => CHALLENGES.find((c) => c.id === id))
}
export const challengesDone = (coop, mapId) => defenseOf(coop).challenges[mapId] ?? []

/** A tower's looks, and whether each is open (by stars in all). */
export const skinsOf = (coop, towerId) => TOWER_BY.get(towerId).skins.map((icon, i) => ({ icon, i, stars: SKIN_STARS[i], open: totalStars(coop) >= SKIN_STARS[i] }))
/** The look worn by each tower: { towerId: emoji }. */
export const skinIcons = (coop) =>
  Object.fromEntries(TOWERS.map((t) => [t.id, t.skins[Math.min(defenseOf(coop).skins[t.id] ?? 0, t.skins.length - 1)]]))
export function wearSkin(coop, towerId, index) {
  const skin = TOWER_BY.has(towerId) ? skinsOf(coop, towerId)[index] : null
  if (!skin?.open) return null
  const d = defenseOf(coop)
  return { ...coop, defense: { ...d, skins: { ...d.skins, [towerId]: index } } }
}

const yesterdayOf = (now) => dayOf(now - 86400000)
/** The daily streak as it stands today (broken if yesterday was missed). */
export function streakOf(coop, now) {
  const s = defenseOf(coop).streak
  return s.day === dayOf(now) || s.day === yesterdayOf(now) ? s.n : 0
}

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
  const gains = { medals: 0, grain: 0, tickets: 0, boosts: [], newStars: 0, firstWin: false, newBest: false, daily: false, challenges: [], streak: 0 }
  const waves = Math.min(MAX_WAVE, Math.max(0, Math.floor(result.waves ?? 0)))
  let defense = { ...d, played: d.played + 1, kills: Math.min(1e9, d.kills + Math.max(0, Math.floor(result.kills ?? 0))) }
  let next = coop
  if (!MAP_IDS.has(result.map)) return { coop: { ...coop, defense }, gains }

  if (result.mode === 'map' && result.won && Array.isArray(result.challenges)) {
    const valid = challengesOf(result.map).map((c) => c.id)
    const old = d.challenges?.[result.map] ?? []
    const fresh = result.challenges.filter((id) => valid.includes(id) && !old.includes(id))
    if (fresh.length) {
      gains.challenges = fresh
      gains.medals += fresh.length * CHALLENGE_MEDALS
      defense = { ...defense, challenges: { ...defense.challenges, [result.map]: [...old, ...fresh] } }
    }
  }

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
    // The streak: a day in a row more, and medals for it.
    const n = streakOf(coop, now) + 1
    gains.streak = n
    gains.medals += Math.min(STREAK_MAX, n - 1)
    defense = { ...defense, streak: { day: dayOf(now), n } }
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

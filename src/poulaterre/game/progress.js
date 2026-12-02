/**
 * A hen's progression, solo: levels, stats, skills, and the adventure state
 * saved on her account (quests, golden feathers, where she stands). Pure
 * functions, no clock and no drawing: the simulation (world/sim.js) calls
 * them, the tests check them.
 */
import { QUESTS } from './quests.js'

export const MAX_LEVEL = 10

/** Total XP needed to reach `level` (level 1 needs 0). Steps grow: 30, 85, 156, 240… */
export function xpForLevel(level) {
  let total = 0
  for (let k = 1; k < Math.min(level, MAX_LEVEL); k++) total += Math.round(30 * k ** 1.5)
  return total
}

/** The level a hen with this much XP has reached. */
export function levelForXp(xp) {
  let level = 1
  while (level < MAX_LEVEL && xp >= xpForLevel(level + 1)) level++
  return level
}

/** { pvMax, attaque } of a hen of this level. */
export const henStats = (level) => ({ pvMax: 20 + 6 * (level - 1), attaque: 3 + Math.floor(1.5 * (level - 1)) })

/** Skills, unlocked by level. `recharge` in seconds; `cout` in grains. */
export const SKILLS = Object.freeze([
  {
    id: 'oeuf',
    nom: 'Œuf explosif',
    court: 'Œuf',
    niveau: 2,
    cout: 3,
    recharge: 6,
    texte: 'Lance un œuf sur le renard le plus proche. Ça éclabousse, ça explose, ça fait mal.',
  },
  {
    id: 'ailes',
    nom: 'Battre des ailes',
    court: 'Ailes',
    niveau: 3,
    cout: 0,
    recharge: 20,
    texte: 'Tu bats des ailes avec une telle conviction que tes blessures en sont gênées : +40 % de PV.',
  },
  {
    id: 'cocorico',
    nom: 'Cocorico de guerre',
    court: 'Cocorico',
    niveau: 5,
    cout: 0,
    recharge: 30,
    duree: 8,
    texte: 'Un cri si glorieux que ton bec frappe 50 % plus fort pendant 8 secondes.',
  },
])

export const skillById = (id) => SKILLS.find((skill) => skill.id === id)

/** Golden feathers hidden in the zone (ids match tilesOf(zone, '*') in reading order). */
export const FEATHER_COUNT = 6

/** The adventure state of a new hen. */
export const newAdventure = () => ({
  v: 1,
  quete: 0, // index in QUESTS; QUESTS.length when the chain is over
  etat: 'a-prendre', // 'a-prendre' (talk to the rooster), 'en-cours', 'a-rendre'
  debut: {}, // totals when the current quest was accepted
  totaux: { tas: 0, renardeaux: 0, oeufs: 0, goupil: 0 },
  plumes: [], // ids of golden feathers found
  titre: null,
  pos: null, // { x, y } tile where the hen last stood
})

/** Reads a saved adventure (a JSON string, or nothing), filling what is missing. */
export function readAdventure(saved) {
  let data = {}
  try {
    data = typeof saved === 'string' ? JSON.parse(saved) : (saved ?? {})
  } catch {
    data = {}
  }
  const base = newAdventure()
  const quete = Number.isInteger(data.quete) ? Math.min(Math.max(data.quete, 0), QUESTS.length) : 0
  return {
    ...base,
    quete,
    etat: ['a-prendre', 'en-cours', 'a-rendre'].includes(data.etat) ? data.etat : 'a-prendre',
    debut: { ...data.debut },
    totaux: { ...base.totaux, ...data.totaux },
    plumes: Array.isArray(data.plumes) ? data.plumes.filter((id) => typeof id === 'string').slice(0, 20) : [],
    titre: typeof data.titre === 'string' ? data.titre : null,
    pos: Number.isInteger(data.pos?.x) && Number.isInteger(data.pos?.y) ? { x: data.pos.x, y: data.pos.y } : null,
  }
}

/** The adventure as saved on the account (a short JSON string). */
export const writeAdventure = (adventure) => JSON.stringify(adventure)

/** The quest the rooster talks about, or null when the chain is over. */
export const currentQuest = (adventure) => QUESTS[adventure.quete] ?? null

/** How far the current quest is: { count, need, done }. */
export function questProgress(adventure, level) {
  const quest = currentQuest(adventure)
  if (!quest) return { count: 0, need: 0, done: true }
  const { type, n } = quest.objectif
  let count
  if (type === 'niveau') count = level
  else if (type === 'plumes') count = adventure.plumes.length
  else count = (adventure.totaux[type] ?? 0) - (adventure.debut[type] ?? 0)
  count = Math.max(0, Math.min(count, n))
  return { count, need: n, done: count >= n }
}

/** Accepts the current quest: progress counts from now on. */
export function acceptQuest(adventure) {
  if (adventure.etat !== 'a-prendre' || !currentQuest(adventure)) return adventure
  return { ...adventure, etat: 'en-cours', debut: { ...adventure.totaux } }
}

/**
 * Something happened in the world ({ type: 'tas' | 'renardeaux' | 'oeufs' | 'goupil' }
 * or { type: 'plume', id }). Returns the new adventure; the quest turns
 * 'a-rendre' when its goal is met.
 */
export function recordEvent(adventure, event, level) {
  let next = adventure
  if (event.type === 'plume') {
    if (adventure.plumes.includes(event.id)) return adventure
    next = { ...adventure, plumes: [...adventure.plumes, event.id] }
  } else if (event.type in adventure.totaux) {
    next = { ...adventure, totaux: { ...adventure.totaux, [event.type]: adventure.totaux[event.type] + 1 } }
  }
  return checkQuest(next, level)
}

/** Turns an ongoing quest 'a-rendre' when its goal is met (also after a level up). */
export function checkQuest(adventure, level) {
  if (adventure.etat === 'en-cours' && questProgress(adventure, level).done) return { ...adventure, etat: 'a-rendre' }
  return adventure
}

/** Hands the quest in: returns { adventure, reward } with the next quest waiting. */
export function completeQuest(adventure) {
  const quest = currentQuest(adventure)
  if (!quest || adventure.etat !== 'a-rendre') return { adventure, reward: null }
  return {
    adventure: {
      ...adventure,
      quete: adventure.quete + 1,
      etat: 'a-prendre',
      debut: {},
      titre: quest.recompense.titre ?? adventure.titre,
    },
    reward: quest.recompense,
  }
}

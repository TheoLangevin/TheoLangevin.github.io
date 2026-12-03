/**
 * A hen's progression, solo: levels, stats, skills, and the adventure state
 * saved on her account (quests, golden feathers, where she stands). Pure
 * functions, no clock and no drawing: the simulation (world/sim.js) calls
 * them, the tests check them.
 */
import { readNest } from './nest.js'
import { DAILY, QUESTS } from './quests.js'

export const MAX_LEVEL = 25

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
  {
    id: 'tornade',
    nom: 'Tornade de plumes',
    court: 'Tornade',
    niveau: 12,
    cout: 4,
    recharge: 10,
    texte: 'Tu tournoies dans un nuage de plumes : chaque ennemi autour de toi prend un coup bien senti.',
  },
])

export const skillById = (id) => SKILLS.find((skill) => skill.id === id)

/** Golden feathers hidden in the zone (ids match tilesOf(zone, '*') in reading order). */
export const FEATHER_COUNT = 6

/** Counted things (totals since the very start); quests count from their acceptance. */
export const TOTALS = Object.freeze([
  'tas',
  'mais',
  'renardeaux',
  'rats',
  'corbeaux',
  'souris',
  'chauves-souris',
  'belettes',
  'buses',
  'chats',
  'chouettes',
  'egouts',
  'araignees',
  'oeufs',
  'goupil',
  'corbak',
  'fouine',
  'grandduc',
  'brutus',
])

/** Things found or done once, each kept as a list of ids. */
const LISTS = ['plumes', 'pages', 'notes', 'almanach', 'lettres', 'leviers', 'rencontres', 'lieux', 'zonesVues']
const LIST_OF_EVENT = {
  plume: 'plumes',
  page: 'pages',
  note: 'notes',
  almanach: 'almanach',
  lettre: 'lettres',
  levier: 'leviers',
  rencontre: 'rencontres',
  lieu: 'lieux',
  zone: 'zonesVues',
}

/** Quest goals counted from what was found, whenever it was found. */
export const FOUND = Object.freeze(['plumes', 'pages', 'notes', 'almanach', 'lettres'])

/** The adventure state of a new hen. */
export const newAdventure = () => ({
  v: 2,
  quete: 0, // index in QUESTS; QUESTS.length when the story so far is over
  etat: 'a-prendre', // 'a-prendre' (talk to the giver), 'en-cours', 'a-rendre'
  debut: {}, // totals when the current quest was accepted
  totaux: Object.fromEntries(TOTALS.map((key) => [key, 0])),
  plumes: [], // golden feathers found (ids)
  pages: [], // grimoire pages found (ids)
  notes: [], // notes of the Fermier found (ids)
  almanach: [], // pages of the Fermier's almanac found (ids)
  lettres: [], // letters of the Fermier found (ids)
  leviers: [], // levers pulled in the Silo (ids zone:l1…)
  rencontres: [], // people met (ids)
  lieux: [], // places reached (ids)
  zonesVues: [], // zones already visited (ids): the chapter card shows once
  titre: null,
  temps: 0, // seconds played with the world on screen, in whole minutes (counted since 3 Dec 2026)
  // The nest (game/nest.js): eggs laid, when they were last counted, the egg being brooded, the chicks, the one following.
  oeufs: 0,
  ponte: null,
  couvee: null,
  poussins: [],
  compagnon: null,
  jour: null, // the day's chores: { date: 'YYYY-MM-DD', quetes: { [person]: { etat: 'en-cours' | 'faite', debut } } }
  zone: 'basse-cour', // where the hen stands…
  pos: null, // …and on which tile { x, y }
})

const ids = (list) =>
  Array.isArray(list) ? [...new Set(list.filter((id) => typeof id === 'string' && id.length <= 40))].slice(0, 40) : []

/** Reads a saved adventure (a JSON string, or nothing), filling what is missing. */
export function readAdventure(saved) {
  let data = {}
  try {
    data = typeof saved === 'string' ? JSON.parse(saved) : (saved ?? {})
  } catch {
    data = {}
  }
  if (!data || typeof data !== 'object') data = {}
  const base = newAdventure()
  const totaux = { ...base.totaux }
  for (const key of TOTALS) if (Number.isInteger(data.totaux?.[key]) && data.totaux[key] >= 0) totaux[key] = data.totaux[key]
  const debut = {}
  for (const key of TOTALS) if (Number.isInteger(data.debut?.[key])) debut[key] = data.debut[key]
  return {
    ...base,
    quete: Number.isInteger(data.quete) ? Math.min(Math.max(data.quete, 0), QUESTS.length) : 0,
    etat: ['a-prendre', 'en-cours', 'a-rendre'].includes(data.etat) ? data.etat : 'a-prendre',
    debut,
    totaux,
    ...Object.fromEntries(LISTS.map((key) => [key, ids(data[key])])),
    titre: typeof data.titre === 'string' ? data.titre : null,
    temps: Number.isInteger(data.temps) && data.temps >= 0 ? Math.min(data.temps, 1e9) : 0,
    ...readNest(data),
    jour: readDay(data.jour),
    zone: typeof data.zone === 'string' ? data.zone : 'basse-cour',
    pos: Number.isInteger(data.pos?.x) && Number.isInteger(data.pos?.y) ? { x: data.pos.x, y: data.pos.y } : null,
  }
}

/** The saved chores of a day, tidied; null when there is nothing sound. */
function readDay(day) {
  if (!day || typeof day.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day.date)) return null
  const quetes = {}
  for (const [person, chore] of Object.entries(day.quetes ?? {})) {
    if (!DAILY[person] || !['en-cours', 'faite'].includes(chore?.etat)) continue
    quetes[person] = { etat: chore.etat, debut: Number.isInteger(chore.debut) && chore.debut >= 0 ? chore.debut : 0 }
  }
  return { date: day.date, quetes }
}

/** The adventure as saved on the account (a short JSON string). */
export const writeAdventure = (adventure) => JSON.stringify(adventure)

/** The quest the rooster talks about, or null when the chain is over. */
export const currentQuest = (adventure) => QUESTS[adventure.quete] ?? null

/** How far the current quest is: { count, need, done }. */
export function questProgress(adventure, level) {
  const quest = currentQuest(adventure)
  if (!quest) return { count: 0, need: 0, done: true }
  const { type, n, cible } = quest.objectif
  let count
  if (type === 'niveau') count = level
  else if (FOUND.includes(type)) count = adventure[type].length
  else if (type === 'rencontre') count = adventure.rencontres.includes(cible) ? 1 : 0
  else if (type === 'lieu') count = adventure.lieux.includes(cible) ? 1 : 0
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
 * Something happened in the world: a counted thing ({ type: one of TOTALS })
 * or a thing found or done once ({ type: 'plume' | 'page' | 'note' | 'almanach' | 'lettre' | 'levier' |
 * 'rencontre' | 'lieu' | 'zone', id }). Returns the new adventure; the quest
 * turns 'a-rendre' when its goal is met.
 */
export function recordEvent(adventure, event, level) {
  let next = adventure
  const list = LIST_OF_EVENT[event.type]
  if (list) {
    if (adventure[list].includes(event.id)) return adventure
    next = { ...adventure, [list]: [...adventure[list], event.id] }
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

// ---- Daily chores ---------------------------------------------------------------

/** A date as the player's calendar shows it: 'YYYY-MM-DD'. */
export function localDay(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** A small stable hash: the same person gets the same chore all day long. */
function hash(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0
  return h
}

const dayOf = (adventure, today) => (adventure.jour?.date === today ? adventure.jour : { date: today, quetes: {} })

/**
 * The chore `person` offers `today`, and where the hen is with it:
 * { chore, etat: 'a-prendre' | 'en-cours' | 'a-rendre' | 'faite', count, need },
 * or null when that person has no chores or has not been met yet.
 */
export function dailyOf(adventure, person, today) {
  const chores = DAILY[person]
  if (!chores || !adventure.rencontres.includes(person)) return null
  const chore = chores[hash(`${today}:${person}`) % chores.length]
  const taken = dayOf(adventure, today).quetes[person]
  if (!taken) return { chore, etat: 'a-prendre', count: 0, need: chore.n }
  if (taken.etat === 'faite') return { chore, etat: 'faite', count: chore.n, need: chore.n }
  const count = Math.max(0, Math.min(chore.n, (adventure.totaux[chore.type] ?? 0) - taken.debut))
  return { chore, etat: count >= chore.n ? 'a-rendre' : 'en-cours', count, need: chore.n }
}

/** Takes today's chore of `person`: it counts from now on. */
export function acceptDaily(adventure, person, today) {
  const daily = dailyOf(adventure, person, today)
  if (daily?.etat !== 'a-prendre') return adventure
  const day = dayOf(adventure, today)
  const debut = adventure.totaux[daily.chore.type] ?? 0
  return { ...adventure, jour: { date: today, quetes: { ...day.quetes, [person]: { etat: 'en-cours', debut } } } }
}

/** Hands today's chore of `person` in: { adventure, reward }, reward null when it is not done. */
export function completeDaily(adventure, person, today) {
  const daily = dailyOf(adventure, person, today)
  if (daily?.etat !== 'a-rendre') return { adventure, reward: null }
  const day = dayOf(adventure, today)
  return {
    adventure: { ...adventure, jour: { date: today, quetes: { ...day.quetes, [person]: { etat: 'faite', debut: 0 } } } },
    reward: daily.chore.recompense,
  }
}

/** The people with a chore today, met or not, in story order. */
export const DAILY_PEOPLE = Object.freeze(Object.keys(DAILY))

/** « 42 min », « 3 h 05 ». */
export function playtimeLabel(seconds) {
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`
}

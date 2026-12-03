/**
 * The nest: a hen lays eggs, even while her player is away, and can brood
 * one to hatch a chick, who then follows her and pecks at her foes. Pure
 * functions of the saved adventure and the time (`now`, in milliseconds), so
 * the tests choose the clock. The clock is the player's own: a cheater could
 * wind it forward, but eggs and chicks only help a little, and only her.
 */

/** One egg every half hour, in the nest or in the world alike, up to a full nest. */
export const LAYING = Object.freeze({ toutes: 30 * 60 * 1000, max: 12 })

/** Brooding an egg takes this long (real time), one at a time. */
export const BROODING = 20 * 60 * 1000

/** How many chicks a hen can keep. */
export const MAX_CHICKS = 12

/** Kinds of chicks and their chances (out of 100), shown to the player as they are. */
export const CHICKS = Object.freeze([
  { id: 'jaune', nom: 'Poussin jaune', chance: 30, couleurs: { b: '#f6d84a', d: '#d8b030' } },
  { id: 'roux', nom: 'Poussin roux', chance: 20, couleurs: { b: '#e08a3a', d: '#b8602a' } },
  { id: 'noir', nom: 'Poussin noir', chance: 15, couleurs: { b: '#4a4960', d: '#2c2b3a' } },
  { id: 'blanc', nom: 'Poussin blanc', chance: 15, couleurs: { b: '#f4f1ea', d: '#cfc8ba' } },
  { id: 'tachete', nom: 'Poussin tacheté', chance: 10, couleurs: { b: '#efe0b8', d: '#8a6a3a' } },
  { id: 'houppette', nom: 'Poussin à houppette', chance: 5, couleurs: { b: '#f6d84a', d: '#c0392b' } },
  { id: 'bleu', nom: 'Poussin bleu', chance: 3, couleurs: { b: '#8fb4e0', d: '#5a7fae' } },
  { id: 'dore', nom: 'Poussin doré', chance: 2, couleurs: { b: '#f4c430', d: '#c08a10' } },
])

/** Names a chick may get when it hatches. */
export const CHICK_NAMES = Object.freeze([
  'Pioupiou',
  'Pépite',
  'Cui-Cui',
  'Plumeau',
  'Coquillette',
  'Grain de Riz',
  'Petit Bec',
  'Duvet',
  'Mimolette',
  'Croquette',
  'Bouboule',
  'Omelette',
  'Paprika',
  'Brioche',
  'Picoti',
  'Noisette',
])

export const chickKind = (id) => CHICKS.find((kind) => kind.id === id) ?? CHICKS[0]

/** The nest as saved, tidied: { oeufs, ponte, couvee, poussins, compagnon }. */
export function readNest(data = {}) {
  const poussins = Array.isArray(data.poussins)
    ? data.poussins
        .filter((p) => p && typeof p.id === 'string' && typeof p.nom === 'string' && CHICKS.some((k) => k.id === p.type))
        .slice(0, MAX_CHICKS)
        .map(({ id, type, nom }) => ({ id: id.slice(0, 8), type, nom: nom.slice(0, 24) }))
    : []
  const time = (t) => (Number.isFinite(t) && t > 0 ? Math.floor(t) : null)
  return {
    oeufs: Number.isInteger(data.oeufs) ? Math.min(Math.max(data.oeufs, 0), LAYING.max) : 0,
    ponte: time(data.ponte),
    couvee: time(data.couvee?.fin) ? { fin: time(data.couvee.fin) } : null,
    poussins,
    compagnon: poussins.some((p) => p.id === data.compagnon) ? data.compagnon : null,
  }
}

/**
 * Eggs laid since the last count: { adventure, pondus }. The first time,
 * the count starts now; a full nest waits (the clock starts again when an
 * egg is used).
 */
export function layEggs(adventure, now) {
  if (!adventure.ponte) return { adventure: { ...adventure, ponte: now }, pondus: 0 }
  if (adventure.oeufs >= LAYING.max) return { adventure: { ...adventure, ponte: now }, pondus: 0 }
  const due = Math.floor((now - adventure.ponte) / LAYING.toutes)
  if (due <= 0) return { adventure, pondus: 0 }
  const pondus = Math.min(due, LAYING.max - adventure.oeufs)
  return {
    adventure: { ...adventure, oeufs: adventure.oeufs + pondus, ponte: adventure.ponte + due * LAYING.toutes },
    pondus,
  }
}

/** Milliseconds until the next egg, or null when the nest is full. */
export function nextEggIn(adventure, now) {
  if (adventure.oeufs >= LAYING.max || !adventure.ponte) return adventure.oeufs >= LAYING.max ? null : LAYING.toutes
  return Math.max(0, adventure.ponte + LAYING.toutes - now)
}

/** Starts brooding an egg: { ok, adventure } or { ok: false, raison }. */
export function startBrooding(adventure, now) {
  if (adventure.couvee) return { ok: false, raison: 'Un œuf est déjà en train de couver.' }
  if (adventure.oeufs < 1) return { ok: false, raison: 'Il te faut un œuf. Ta poule pond toute seule, une fois par demi-heure.' }
  if (adventure.poussins.length >= MAX_CHICKS) return { ok: false, raison: 'Ton nid est plein de poussins. Ils sont déjà douze.' }
  return { ok: true, adventure: { ...adventure, oeufs: adventure.oeufs - 1, couvee: { fin: now + BROODING } } }
}

/** Picks a kind of chick from its chances (`roll` in [0, 1)). */
export function pickChick(roll) {
  let total = roll * 100
  for (const kind of CHICKS) {
    if (total < kind.chance) return kind
    total -= kind.chance
  }
  return CHICKS[0]
}

/**
 * Hatches the brooded egg once its time has come: { adventure, poussin }
 * (poussin null when nothing hatched). The first chick follows the hen.
 */
export function hatch(adventure, now, rng = Math.random) {
  if (!adventure.couvee || now < adventure.couvee.fin) return { adventure, poussin: null }
  const kind = pickChick(rng())
  const taken = new Set(adventure.poussins.map((p) => p.nom))
  const names = CHICK_NAMES.filter((name) => !taken.has(name))
  const nom = (names.length ? names : CHICK_NAMES)[Math.floor(rng() * (names.length || CHICK_NAMES.length))]
  const used = new Set(adventure.poussins.map((p) => p.id))
  let n = 1
  while (used.has(`c${n}`)) n++
  const poussin = { id: `c${n}`, type: kind.id, nom }
  return {
    adventure: {
      ...adventure,
      couvee: null,
      poussins: [...adventure.poussins, poussin],
      compagnon: adventure.compagnon ?? poussin.id,
    },
    poussin,
  }
}

/** « 12 min », « 1 h 05 » before something happens. */
export function waitLabel(ms) {
  const minutes = Math.max(1, Math.ceil(ms / 60000))
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`
}

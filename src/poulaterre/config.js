/**
 * Poulaterre settings in one place. The Firebase project is La Poule Traverse's
 * (same Google accounts); Poulaterre keeps its own data in a Realtime Database
 * of that project, protected by database.rules.json at the root of the
 * repository. Several values here are repeated in those rules: a test
 * (__tests__/rules.test.js) fails if the two drift apart.
 */

/** The project's Realtime Database (europe-west1, close to French players). */
export const DATABASE_URL = 'https://la-poule-traverse-default-rtdb.europe-west1.firebasedatabase.app'

/** A hen's name: 3 to 16 characters. */
export const NAME_MIN = 3
export const NAME_MAX = 16

/** What a new hen starts with. Step 1 of the plan: these cannot change yet. */
export const START = Object.freeze({ niveau: 1, xp: 0, graines: 0 })

/**
 * Plumages a player can pick. `b` is the body, `d` its shade, `h` its
 * highlight (keys of the hen sprite, art/hen.js).
 */
export const PLUMAGES = Object.freeze([
  { id: 'rousse', label: 'Rousse', colors: { b: '#c8642c', d: '#8f4320', h: '#e8965a' } },
  { id: 'blanche', label: 'Blanche', colors: { b: '#efe9dd', d: '#c4baa8', h: '#ffffff' } },
  { id: 'noire', label: 'Noire', colors: { b: '#4a4960', d: '#2c2b3a', h: '#6f6d8c' } },
  { id: 'doree', label: 'Dorée', colors: { b: '#e0a92e', d: '#a8761a', h: '#f5d47a' } },
  { id: 'bleue', label: 'Bleue', colors: { b: '#6f86a6', d: '#4c5f7c', h: '#a3b5ce' } },
  { id: 'fauve', label: 'Fauve', colors: { b: '#d9a066', d: '#a8743f', h: '#efc694' } },
])

export const DEFAULT_PLUMAGE = 'rousse'

/** The plumage with this id, or the default one. */
export const plumageById = (id) => PLUMAGES.find((plumage) => plumage.id === id) ?? PLUMAGES[0]

export const isPlumage = (id) => PLUMAGES.some((plumage) => plumage.id === id)

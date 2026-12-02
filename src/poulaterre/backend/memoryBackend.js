import { nameKey } from '../domain/name.js'
import { NameTakenError, checkProgress, newHen, readChoice } from '../domain/profile.js'

/**
 * The same contract as the Firebase backend, kept in memory: the tests run on
 * it, and on a local server `/poulaterre/?demo` plays without any network.
 * It applies the rules database.rules.json enforces for step 1 (names unique
 * case aside, a player writes only their own hen).
 *
 * Contract (both backends):
 *   init()                              loads what the backend needs
 *   onUserChanged(listener)             listener(user | null) now and on each change; returns unsubscribe
 *   signIn() / signOut()
 *   getConfig()                         { ouvert, message, pret }
 *   loadHen(uid)                        the hen, or null
 *   isNameFree(nom, uid)
 *   createHen(uid, { nom, couleur })    the saved hen; NameTakenError, InvalidHenError
 *   updateHen(uid, hen, { nom, couleur })
 *   saveProgress(uid, { niveau, xp, graines, aventure })   InvalidHenError when the rules would refuse it
 */
export function createMemoryBackend({ user = null, config = {}, now = () => Date.now() } = {}) {
  let current = user
  let settings = { ouvert: true, message: null, ...config }
  const listeners = new Set()
  const hens = new Map()
  const names = new Map()

  const emit = () => listeners.forEach((listener) => listener(current))
  const copy = (hen) => (hen ? { ...hen } : null)

  const isNameFree = async (nom, uid) => {
    const owner = names.get(nameKey(nom))
    return !owner || owner === uid
  }

  return {
    async init() {},

    onUserChanged(listener) {
      listeners.add(listener)
      queueMicrotask(() => listener(current))
      return () => listeners.delete(listener)
    },

    async signIn() {
      current = { uid: 'demo', name: 'Poule de démo', email: null, photo: null }
      emit()
      return current
    },

    async signOut() {
      current = null
      emit()
    },

    async getConfig() {
      return { pret: true, ...settings }
    },

    async loadHen(uid) {
      return copy(hens.get(uid))
    },

    isNameFree,

    async createHen(uid, choice) {
      const { nom, couleur } = readChoice(choice)
      if (!(await isNameFree(nom, uid))) throw new NameTakenError()
      const hen = newHen({ nom, couleur }, now())
      hens.set(uid, hen)
      names.set(nameKey(nom), uid)
      return copy(hen)
    },

    async updateHen(uid, previous, choice) {
      const { nom, couleur } = readChoice(choice)
      if (!(await isNameFree(nom, uid))) throw new NameTakenError()
      const hen = { ...hens.get(uid), nom, couleur, majLe: now() }
      if (nameKey(previous.nom) !== nameKey(nom)) names.delete(nameKey(previous.nom))
      names.set(nameKey(nom), uid)
      hens.set(uid, hen)
      return copy(hen)
    },

    async saveProgress(uid, progress) {
      const hen = hens.get(uid)
      checkProgress(hen, progress)
      const { niveau, xp, graines, aventure } = progress
      hens.set(uid, { ...hen, niveau, xp, graines, aventure, majLe: now() })
      return copy(hens.get(uid))
    },

    /** Tests only: change the server settings, or sign in as someone. */
    setConfig(values) {
      settings = { ...settings, ...values }
    },
    signInAs(someone) {
      current = someone
      emit()
    },
  }
}

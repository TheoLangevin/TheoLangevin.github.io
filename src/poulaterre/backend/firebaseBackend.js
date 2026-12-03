import { FIREBASE_CONFIG, FIREBASE_SDK_VERSION } from '../../poule/account/firebase/config.js'
import { createFirebaseAuth } from '../../poule/account/firebase/createFirebaseAuth.js'
import { DATABASE_URL } from '../config.js'
import { nameKey } from '../domain/name.js'
import { NameTakenError, checkProgress, newHen, readChoice } from '../domain/profile.js'

/**
 * Poulaterre on Firebase: Google sign-in shared with La Poule Traverse (same
 * project, same site, so a player signed in there is signed in here too) and
 * a Realtime Database for the game. The SDK comes from Google's CDN, pinned
 * to the version La Poule Traverse uses. The contract is described in
 * memoryBackend.js; database.rules.json is what really protects the data.
 */
const BASE = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/`
const load = (name) => import(/* @vite-ignore */ `${BASE}firebase-${name}.js`)

/** True for "permission denied": the rules refused, or are not published yet. */
const isDenied = (error) => /permission[_ -]denied/i.test(`${error?.code ?? ''} ${error?.message ?? ''}`)

export function createFirebaseBackend() {
  let auth = null
  let db = null
  let rtdb = null
  let clockOffset = 0 // the server's time minus the device's, as Firebase measures it

  const read = async (path) => (await rtdb.get(rtdb.ref(db, path))).val()

  const isNameFree = async (nom, uid) => {
    const owner = await read(`noms/${nameKey(nom)}`)
    return owner === null || owner === uid
  }

  /** Writes several paths at once (all or nothing); a refusal caused by a name taken meanwhile becomes NameTakenError. */
  const writeAll = async (changes, nom, uid) => {
    try {
      await rtdb.update(rtdb.ref(db), changes)
    } catch (error) {
      if (isDenied(error) && !(await isNameFree(nom, uid))) throw new NameTakenError()
      throw error
    }
  }

  return {
    async init() {
      if (db) return
      if (!FIREBASE_CONFIG || !DATABASE_URL) throw new Error('Poulaterre n’est relié à aucun projet Firebase.')
      const [app, authSdk, database] = await Promise.all([load('app'), load('auth'), load('database')])
      const firebaseApp = app.initializeApp({ ...FIREBASE_CONFIG, databaseURL: DATABASE_URL })
      auth = createFirebaseAuth({ auth: authSdk.getAuth(firebaseApp), authSdk })
      db = database.getDatabase(firebaseApp)
      rtdb = database
      rtdb.onValue(rtdb.ref(db, '.info/serverTimeOffset'), (snap) => (clockOffset = snap.val() ?? 0))
    },

    serverTime: () => Date.now() + clockOffset,

    /**
     * Live presence in a zone (/zones/{zone}/presents): the player's own hen,
     * removed by the server if the connection drops, and the others, heard
     * as they come, move and go. Only the player's zone is listened to.
     */
    async joinZone(uid, zone, { onChange }) {
      const presents = rtdb.ref(db, `zones/${zone}/presents`)
      const mine = rtdb.ref(db, `zones/${zone}/presents/${uid}`)
      await rtdb.onDisconnect(mine).remove()
      const others = new Map()
      const heard = (snap) => {
        if (snap.key === uid) return
        others.set(snap.key, snap.val())
        onChange(new Map(others))
      }
      const unsubscribe = [
        rtdb.onChildAdded(presents, heard),
        rtdb.onChildChanged(presents, heard),
        rtdb.onChildRemoved(presents, (snap) => {
          others.delete(snap.key)
          onChange(new Map(others))
        }),
      ]
      return {
        send: (present) => rtdb.set(mine, { ...present, t: rtdb.serverTimestamp() }),
        async leave() {
          unsubscribe.forEach((stop) => stop())
          await rtdb.remove(mine)
          await rtdb.onDisconnect(mine).cancel()
        },
      }
    },

    onUserChanged: (listener) => auth.onUserChanged(listener),
    signIn: () => auth.signIn(),
    signOut: () => auth.signOut(),

    /** The game's switch (/config): closed when `ouvert` is false. Not ready when the rules are not published. */
    async getConfig() {
      try {
        const config = (await read('config')) ?? {}
        return { pret: true, ouvert: config.ouvert !== false, message: config.message ?? null }
      } catch (error) {
        if (isDenied(error)) return { pret: false, ouvert: false, message: null }
        throw error
      }
    },

    loadHen: (uid) => read(`joueurs/${uid}`),

    isNameFree,

    async createHen(uid, choice) {
      const { nom, couleur } = readChoice(choice)
      if (!(await isNameFree(nom, uid))) throw new NameTakenError()
      const stamp = rtdb.serverTimestamp()
      await writeAll({ [`joueurs/${uid}`]: newHen({ nom, couleur }, stamp), [`noms/${nameKey(nom)}`]: uid }, nom, uid)
      return read(`joueurs/${uid}`)
    },

    async updateHen(uid, previous, choice) {
      const { nom, couleur } = readChoice(choice)
      if (!(await isNameFree(nom, uid))) throw new NameTakenError()
      const changes = {
        [`joueurs/${uid}/nom`]: nom,
        [`joueurs/${uid}/couleur`]: couleur,
        [`joueurs/${uid}/majLe`]: rtdb.serverTimestamp(),
        [`noms/${nameKey(nom)}`]: uid,
      }
      // The old name is released in the same write (unless only its case changed: same key).
      if (nameKey(previous.nom) !== nameKey(nom)) changes[`noms/${nameKey(previous.nom)}`] = null
      await writeAll(changes, nom, uid)
      return read(`joueurs/${uid}`)
    },

    /** Level, XP, grains and the adventure, in one write. */
    async saveProgress(uid, progress, previous) {
      if (previous) checkProgress(previous, progress)
      const { niveau, xp, graines, aventure } = progress
      await rtdb.update(rtdb.ref(db, `joueurs/${uid}`), {
        niveau,
        xp,
        graines,
        aventure,
        majLe: rtdb.serverTimestamp(),
      })
    },
  }
}

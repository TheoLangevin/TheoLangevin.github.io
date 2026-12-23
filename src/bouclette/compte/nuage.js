import { CloudConflictError } from '../../poule/account/cloud.js'

/** La sauvegarde de Bouclette dans Firestore : bouclettes/{uid} { save, rev, createdAt, updatedAt }, privée (firestore.rules). */
export function createNuage({ db, firestoreSdk }) {
  const { doc, getDocFromServer, runTransaction, serverTimestamp } = firestoreSdk
  const ref = (uid) => doc(db, 'bouclettes', uid)
  return {
    async charger(uid) {
      const s = await getDocFromServer(ref(uid))
      return s.exists() ? { rev: s.data().rev, texte: s.data().save } : null
    },
    envoyer: (uid, texte, revAttendue) =>
      runTransaction(db, async (t) => {
        const s = await t.get(ref(uid))
        const actuelle = s.exists() ? s.data().rev : 0
        if (actuelle !== revAttendue) throw new CloudConflictError(actuelle)
        const rev = actuelle + 1
        if (s.exists()) t.update(ref(uid), { save: texte, rev, updatedAt: serverTimestamp() })
        else t.set(ref(uid), { save: texte, rev, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
        return rev
      }),
  }
}

/** Le même contrat en mémoire, pour les tests. */
export function createNuageMemoire() {
  const docs = new Map()
  return {
    docs,
    charger: async (uid) => (docs.has(uid) ? { ...docs.get(uid) } : null),
    async envoyer(uid, texte, revAttendue) {
      const actuelle = docs.get(uid)?.rev ?? 0
      if (actuelle !== revAttendue) throw new CloudConflictError(actuelle)
      docs.set(uid, { rev: actuelle + 1, texte })
      return actuelle + 1
    },
  }
}

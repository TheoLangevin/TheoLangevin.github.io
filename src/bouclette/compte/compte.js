import { createFirebaseAuth, describeAuthError } from '../../poule/account/firebase/createFirebaseAuth.js'
import { accountsEnabled, loadFirebase } from '../../poule/account/firebase/loadFirebase.js'
import { createNuage } from './nuage.js'
import { createSynchro } from './synchro.js'

const CLE = 'bouclette.compte'
const memoire = {
  lire() { try { return JSON.parse(localStorage.getItem(CLE)) } catch { return null } },
  ecrire(m) { try { localStorage.setItem(CLE, JSON.stringify(m)) } catch { /* pas de stockage */ } },
}

/** Une erreur en mots simples, ou null s'il n'y a rien à dire. */
export function expliquer(erreur) {
  const code = erreur?.code ?? ''
  if (code === 'permission-denied') return 'La sauvegarde en ligne n’est pas encore ouverte. Ta partie reste enregistrée sur cet appareil.'
  if (/^auth\//.test(code)) return describeAuthError(erreur)
  return 'Le compte est injoignable. Ta partie reste enregistrée ici et partira dès que possible.'
}

/**
 * Le compte Google du site, partagé avec La Poule Traverse et Poulaterre :
 * connecté là-bas, on l'est ici aussi. surChange reçoit { pret, joueur, etat, conflit, erreur }.
 */
export function createCompte({ jeu, surChange }) {
  const vue = { pret: false, joueur: null, etat: 'chargement', conflit: null, erreur: null }
  const dire = (plus) => { Object.assign(vue, plus); surChange(vue) }
  let auth = null
  let synchro = null
  let demande = null // options de la prochaine connexion, posées par un clic

  async function demarrer() {
    if (!accountsEnabled()) return
    try {
      const f = await loadFirebase()
      auth = createFirebaseAuth(f)
      synchro = createSynchro({ nuage: createNuage(f), jeu, memoire, surEtat: ({ etat, conflit, erreur }) => dire({ etat, conflit, erreur: erreur ? expliquer(erreur) : null }) })
      dire({ pret: true, etat: 'deconnecte', erreur: null })
      auth.onUserChanged(async (joueur) => {
        if (!joueur) { vue.joueur = null; synchro.deconnecter(); return }
        if (vue.joueur?.uid === joueur.uid) return
        dire({ joueur })
        const options = demande
        demande = null
        const r = await synchro.connecter(joueur.uid, options ?? undefined)
        options?.fin?.(r)
      })
    } catch (erreur) {
      console.warn('[bouclette] compte indisponible :', erreur)
      dire({ pret: false, etat: 'indisponible', erreur: expliquer(erreur) })
    }
  }
  demarrer()

  return {
    vue,
    /** À appeler directement depuis un clic, sinon le navigateur bloque la fenêtre Google. */
    async connexion(options = {}) {
      if (vue.joueur) return options.fin?.(await synchro.actualiser(options))
      if (!auth) { demarrer(); return dire({ erreur: 'Le compte se charge encore. Réessaie dans un instant.' }) }
      demande = options
      try { dire({ erreur: null }); await auth.signIn() } catch (erreur) { demande = null; dire({ erreur: expliquer(erreur) }) }
    },
    deconnexion: async () => { await synchro?.envoyerMaintenant(); await auth?.signOut() },
    change: () => synchro?.change(),
    envoyer: () => synchro?.envoyerMaintenant(),
    actualiser: () => synchro?.actualiser(),
    choisir: (cote) => synchro?.choisir(cote),
    recommence: () => synchro?.recommence(),
  }
}

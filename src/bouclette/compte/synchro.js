import { CloudConflictError } from '../../poule/account/cloud.js'

/**
 * Garde la Bouclette de l'appareil et celle du compte au même point.
 *
 * L'appareil fait foi pendant le jeu ; le compte en garde une copie numérotée
 * (rev). Le temps qui passe n'est pas un changement : l'absence se rejoue au
 * chargement. Seuls les gestes du joueur comptent : chacun pose une marque neuve (S.gestes). Si les deux
 * côtés ont bougé, c'est au joueur de choisir.
 *
 * nuage   { charger(uid) → { rev, texte } | null, envoyer(uid, texte, revAttendue) → rev }
 * jeu     { etat() → { eclose, ne, gestes }, texte(), decrire(texte?) → résumé, remplacer(texte), libre() }
 * memoire { lire(), ecrire(m) } : { uid, rev, ne, gestes, neuf }, sur l'appareil
 */
export function decider({ uid, mem, local, distant }) {
  const lie = mem?.uid === uid
  if (!local.eclose) return distant && !(lie && mem.neuf) ? 'recevoir' : 'rien'
  if (!distant) return 'envoyer'
  if (distant.ne === local.ne && distant.gestes === local.gestes) return 'noter'
  const change = !lie || mem.ne !== local.ne || mem.gestes !== local.gestes
  if (lie && mem.rev === distant.rev) return change ? 'envoyer' : 'rien'
  return change ? 'demander' : 'recevoir'
}

export function createSynchro({ nuage, jeu, memoire, surEtat = () => {}, delai = 4000, ecart = 15000, maintenant = () => Date.now() }) {
  let uid = null
  let file = Promise.resolve()
  let minuterie = null
  let dernier = -Infinity
  let conflit = null

  const dire = (etat, plus = {}) => surEtat({ etat, conflit, ...plus })
  const noter = (rev) => {
    const { ne, gestes } = jeu.etat()
    memoire.ecrire({ uid, rev, ne, gestes, neuf: false })
  }

  /** Un seul échange à la fois ; si le joueur change de compte entre-temps, on abandonne. */
  function enFile(travail) {
    const pour = uid
    const suite = file.then(() => (pour && pour === uid ? travail(pour) : { action: 'rien' }))
    file = suite.catch(() => {})
    return suite.catch((erreur) => {
      if (pour === uid) dire('erreur', { erreur })
      return { action: 'erreur', erreur }
    })
  }

  async function envoyer(pour, revAttendue) {
    const { ne, gestes } = jeu.etat()
    const rev = await nuage.envoyer(pour, jeu.texte(), revAttendue)
    if (pour !== uid) return
    dernier = maintenant()
    // Ce qui a bougé pendant l'envoi reste à envoyer.
    memoire.ecrire({ uid, rev, ne, gestes, neuf: false })
    conflit = null
  }

  function recevoir(distant) {
    jeu.remplacer(distant.texte)
    noter(distant.rev)
    conflit = null
  }

  async function comparer(pour, { force = false } = {}) {
    dire('en-cours')
    const brut = await nuage.charger(pour)
    if (pour !== uid) return { action: 'rien' }
    // Une sauvegarde illisible lève une erreur ici : on ne l'écrase jamais.
    const distant = brut && { ...brut, ...jeu.decrire(brut.texte) }
    const local = jeu.etat()
    const action = force && distant && !local.eclose ? 'recevoir' : decider({ uid: pour, mem: memoire.lire(), local, distant })
    if ((action === 'recevoir' || action === 'demander') && !jeu.libre()) {
      dire('attente')
      return { action: 'attendre' }
    }
    if (action === 'envoyer') await envoyer(pour, distant?.rev ?? 0)
    if (action === 'recevoir') recevoir(distant)
    if (action === 'noter') noter(distant.rev)
    conflit = action === 'demander' ? { appareil: jeu.decrire(), compte: jeu.decrire(distant.texte), rev: distant.rev } : null
    dire(conflit ? 'conflit' : 'a-jour')
    return { action, vide: !distant }
  }

  const aEnvoyer = () => {
    const m = memoire.lire()
    const l = jeu.etat()
    return l.eclose && (m?.uid !== uid || m.ne !== l.ne || m.gestes !== l.gestes)
  }

  const service = {
    connecter(nouvelUid, options) {
      uid = nouvelUid
      conflit = null
      return enFile((pour) => comparer(pour, options))
    },
    deconnecter() {
      clearTimeout(minuterie)
      minuterie = null
      uid = null
      conflit = null
      dire('deconnecte')
    },
    /** Le joueur a fait quelque chose : on envoie un peu plus tard, sans harceler le serveur. */
    change() {
      if (!uid || conflit || minuterie) return
      minuterie = setTimeout(service.envoyerMaintenant, Math.max(delai, dernier + ecart - maintenant()))
    },
    envoyerMaintenant() {
      clearTimeout(minuterie)
      minuterie = null
      if (!uid || conflit) return Promise.resolve({ action: 'rien' })
      return enFile(async (pour) => {
        if (!aEnvoyer()) return { action: 'rien' }
        const m = memoire.lire()
        if (m?.uid !== pour) return comparer(pour)
        dire('en-cours')
        try {
          await envoyer(pour, m.rev)
        } catch (erreur) {
          if (erreur instanceof CloudConflictError) return comparer(pour)
          throw erreur
        }
        dire('a-jour')
        return { action: 'envoyer' }
      })
    },
    /** Retour sur la page : un autre appareil a peut-être joué. */
    actualiser(options) {
      return uid && !conflit ? enFile((pour) => comparer(pour, options)) : Promise.resolve({ action: 'rien' })
    },
    /** Réponse au conflit : garder la Bouclette de l'« appareil » ou celle du « compte ». */
    choisir(cote) {
      if (!conflit) return Promise.resolve({ action: 'rien' })
      const { rev } = conflit
      return enFile(async (pour) => {
        dire('en-cours')
        if (cote === 'compte') {
          const distant = await nuage.charger(pour)
          if (pour !== uid) return { action: 'rien' }
          if (distant) recevoir(distant)
        } else {
          try {
            await envoyer(pour, rev)
          } catch (erreur) {
            if (!(erreur instanceof CloudConflictError)) throw erreur
            conflit = null
            return comparer(pour)
          }
        }
        dire('a-jour')
        return { action: cote }
      })
    },
    /** Le joueur recommence : la nouvelle brebis remplacera celle du compte à sa naissance. */
    recommence() {
      const m = memoire.lire()
      if (uid && m?.uid === uid) memoire.ecrire({ ...m, neuf: true })
    },
  }
  return service
}

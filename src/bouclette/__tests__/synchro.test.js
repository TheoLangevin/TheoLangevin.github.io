import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createNuageMemoire } from '../compte/nuage.js'
import { createSynchro } from '../compte/synchro.js'
import { depuisTexte, enTexte } from '../sauvegarde.js'
import { marque, nouvelle } from '../sim.js'

/** Un appareil : sa partie, sa mémoire du compte, sa synchro. */
function appareil(nuage, options = {}) {
  const a = { S: { ...nouvelle(options.ne ?? 1000), eclose: options.eclose ?? true }, mem: null, etats: [], libre: true }
  a.synchro = createSynchro({
    nuage,
    memoire: { lire: () => a.mem, ecrire: (m) => (a.mem = m) },
    surEtat: (e) => a.etats.push(e),
    jeu: {
      etat: () => ({ eclose: a.S.eclose, ne: a.S.ne, gestes: a.S.gestes }),
      libre: () => a.libre,
      texte: () => enTexte(a.S),
      remplacer: (t) => (a.S = depuisTexte(t)),
      decrire: (t) => { const S = t ? depuisTexte(t) : a.S; return { ne: S.ne, gestes: S.gestes, grelots: S.grelots } },
    },
  })
  a.joue = (grelots) => { a.S.grelots = grelots; a.S.gestes = marque(); a.synchro.change() }
  return a
}

describe('le compte de Bouclette', () => {
  let nuage
  beforeEach(() => { vi.useFakeTimers(); nuage = createNuageMemoire() })
  afterEach(() => vi.useRealTimers())

  it('première connexion : la partie de l’appareil monte sur le compte, sans les photos', async () => {
    const a = appareil(nuage); a.S.photos = [{ d: 'image' }]
    expect((await a.synchro.connecter('theo')).action).toBe('envoyer')
    expect(depuisTexte(nuage.docs.get('theo').texte).photos).toEqual([])
    expect(a.etats.at(-1).etat).toBe('a-jour')
  })

  it('nouvel appareil, agneau pas encore né : la brebis du compte arrive', async () => {
    const a = appareil(nuage); a.S.grelots = 77; await a.synchro.connecter('theo')
    const b = appareil(nuage, { ne: 2000, eclose: false })
    expect((await b.synchro.connecter('theo')).action).toBe('recevoir')
    expect(b.S.grelots).toBe(77); expect(b.S.ne).toBe(1000)
  })

  it('jouer envoie une seule fois après un délai, et l’autre appareil suit sans question', async () => {
    const a = appareil(nuage), b = appareil(nuage, { ne: 2000, eclose: false })
    await a.synchro.connecter('theo'); await b.synchro.connecter('theo')
    a.joue(50); a.joue(60); a.joue(70); expect(nuage.docs.get('theo').rev).toBe(1)
    await vi.advanceTimersByTimeAsync(20000)
    expect(nuage.docs.get('theo').rev).toBe(2)
    expect((await b.synchro.actualiser()).action).toBe('recevoir'); expect(b.S.grelots).toBe(70)
    expect((await b.synchro.actualiser()).action).not.toBe('recevoir')
  })

  it('le temps qui passe seul n’envoie rien et ne crée pas de conflit', async () => {
    const a = appareil(nuage); await a.synchro.connecter('theo'); a.S.faim = 3; a.S.vu += 9e6
    expect((await a.synchro.envoyerMaintenant()).action).toBe('rien'); expect(nuage.docs.get('theo').rev).toBe(1)
  })

  async function deuxCotes() {
    const a = appareil(nuage), b = appareil(nuage, { ne: 2000, eclose: false })
    await a.synchro.connecter('theo'); await b.synchro.connecter('theo')
    a.joue(100); await a.synchro.envoyerMaintenant(); b.joue(200); const r = await b.synchro.envoyerMaintenant()
    return { a, b, r }
  }
  it('deux appareils ont joué : rien n’est écrasé, le joueur choisit', async () => {
    const { b, r } = await deuxCotes()
    expect(r.action).toBe('demander'); expect(b.S.grelots).toBe(200)
    expect(depuisTexte(nuage.docs.get('theo').texte).grelots).toBe(100)
    expect(b.etats.at(-1).conflit).toMatchObject({ appareil: { grelots: 200 }, compte: { grelots: 100 } })
    b.joue(300); await vi.advanceTimersByTimeAsync(60000); expect(nuage.docs.get('theo').rev).toBe(2)
  })
  it('garder l’appareil', async () => { const { b } = await deuxCotes(); await b.synchro.choisir('appareil'); expect(depuisTexte(nuage.docs.get('theo').texte).grelots).toBe(200); expect(b.etats.at(-1)).toMatchObject({ etat: 'a-jour', conflit: null }) })
  it('garder le compte', async () => { const { b } = await deuxCotes(); await b.synchro.choisir('compte'); expect(b.S.grelots).toBe(100); expect((await b.synchro.envoyerMaintenant()).action).toBe('rien') })

  it('une autre brebis déjà née sur l’appareil : on demande, même à la première connexion', async () => {
    await appareil(nuage).synchro.connecter('theo'); const b = appareil(nuage, { ne: 2000 }); b.S.gestes = 5
    expect((await b.synchro.connecter('theo')).action).toBe('demander')
  })
  it('partie déjà transférée par code : reconnue, sans question', async () => {
    const a = appareil(nuage); await a.synchro.connecter('theo'); const b = appareil(nuage, { ne: 2000 }); b.S = depuisTexte(enTexte(a.S))
    expect((await b.synchro.connecter('theo')).action).toBe('noter')
  })

  it('recommencer : l’ancienne ne revient pas pendant la naissance, la nouvelle la remplace', async () => {
    const a = appareil(nuage); await a.synchro.connecter('theo'); a.synchro.recommence(); a.S = { ...nouvelle(3000), eclose: false }
    expect((await a.synchro.actualiser()).action).toBe('rien')
    a.S.eclose = true; a.joue(12); await a.synchro.envoyerMaintenant(); expect(depuisTexte(nuage.docs.get('theo').texte).ne).toBe(3000)
  })
  it('« J’ai déjà une Bouclette » la fait revenir quand même', async () => {
    const a = appareil(nuage); await a.synchro.connecter('theo'); a.synchro.recommence(); a.S = { ...nouvelle(3000), eclose: false }
    expect((await a.synchro.actualiser({ force: true })).action).toBe('recevoir'); expect(a.S.ne).toBe(1000)
  })

  it('en plein mini-jeu, la partie n’est pas remplacée ; elle l’est ensuite', async () => {
    const a = appareil(nuage), b = appareil(nuage, { ne: 2000, eclose: false }); await a.synchro.connecter('theo'); await b.synchro.connecter('theo'); a.joue(90); await a.synchro.envoyerMaintenant(); b.libre = false
    expect((await b.synchro.actualiser()).action).toBe('attendre'); expect(b.S.grelots).toBe(25); b.libre = true; expect((await b.synchro.actualiser()).action).toBe('recevoir')
  })

  it('panne : signalée, puis envoyée au geste suivant', async () => {
    const a = appareil(nuage); await a.synchro.connecter('theo'); const vrai = nuage.envoyer; nuage.envoyer = async () => { throw new Error('réseau') }
    a.joue(44); await vi.advanceTimersByTimeAsync(20000); expect(a.etats.at(-1).etat).toBe('erreur'); nuage.envoyer = vrai
    a.joue(45); await vi.advanceTimersByTimeAsync(20000); expect(depuisTexte(nuage.docs.get('theo').texte).grelots).toBe(45)
  })
  it('sauvegarde illisible sur le compte : jamais écrasée', async () => {
    nuage.docs.set('theo', { rev: 4, texte: '{"cassé":1}' }); const a = appareil(nuage)
    expect((await a.synchro.connecter('theo')).action).toBe('erreur'); a.joue(5); await vi.advanceTimersByTimeAsync(60000); expect(nuage.docs.get('theo')).toEqual({ rev: 4, texte: '{"cassé":1}' })
  })
  it('changement de compte pendant un échange : la brebis de l’un n’arrive pas chez l’autre', async () => {
    const a = appareil(nuage); let ok; const vrai = nuage.charger; nuage.charger = (u) => new Promise((r) => { ok = () => r(vrai(u)) })
    const p = a.synchro.connecter('theo'); await Promise.resolve(); await Promise.resolve(); a.synchro.deconnecter(); ok(); await p; expect(nuage.docs.size).toBe(0)
  })
})

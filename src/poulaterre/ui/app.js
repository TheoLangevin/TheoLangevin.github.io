import { describeAuthError } from '../../poule/account/firebase/createFirebaseAuth.js'
import { DEFAULT_PLUMAGE, NAME_MAX, NAME_MIN, PLUMAGES, plumageById } from '../config.js'
import { checkName } from '../domain/name.js'
import { grainsLabel } from '../domain/profile.js'
import { playtimeLabel, readAdventure } from '../game/progress.js'
import { createGame } from '../world/game.js'
import { h } from './dom.js'
import { createHenView } from './henView.js'

/** What the hen screen says about where the hen stands, and its button. */
const WHERE = {
  'basse-cour': {
    lore: 'La Basse-cour t’attend. Les renardeaux aussi. Et Goupil le Fourbe, au sud-est, qui ne promet rien.',
    bouton: 'Entrer dans la Basse-cour',
  },
  champs: {
    lore: 'Les Champs de Maïs t’attendent. Mémé Pintade aussi, et ses rhumatismes. Et les corbeaux, qui ne t’aiment pas.',
    bouton: 'Retourner dans les Champs',
  },
  silo: {
    lore: 'Le Silo t’attend : ses souris grises, ses ténèbres, et Dame Fouine tout en haut. Pépin compte sur toi. Il compte sur tout le monde, c’est son métier.',
    bouton: 'Retourner dans le Silo',
  },
  ferme: {
    lore: 'La Ferme Abandonnée t’attend sous la lune. Barnabé rumine, les chouettes veillent, et le Grand-Duc collectionne tout ce qui brille.',
    bouton: 'Retourner à la Ferme',
  },
  maison: {
    lore: 'La maison du Fermier t’attend, à pas de loup. Mistigri somnole près de la porte, la lanterne du Fermier passe et repasse, et Brutus garde la cave.',
    bouton: 'Retourner chez le Fermier',
  },
}

/**
 * The screens, one at a time in `root`:
 *   loading → signed out → (closed | hen creation | the player's hen ⇄ edit | the Basse-cour)
 * `backend` follows the contract in backend/memoryBackend.js.
 */
export function createApp(root, backend) {
  let user = null
  let hen = null
  let visit = 0 // bumped on each sign-in change: answers for an older visit are dropped
  let current = [] // clean-ups of the screen on display
  let pending = [] // clean-ups of the screen being built

  const own = (dispose) => pending.push(dispose)

  function show(screen) {
    current.forEach((dispose) => dispose())
    current = pending
    pending = []
    root.replaceChildren(screen)
    globalThis.scrollTo?.(0, 0)
  }

  const brand = () =>
    h('header', { class: 'brand' }, h('h1', {}, 'Poulaterre'), h('p', { class: 'subtitle' }, 'La Quête du Grain Sacré'))

  const screen = (...children) => h('div', { class: 'screen' }, brand(), ...children)
  const card = (...children) => h('section', { class: 'card' }, ...children)

  /** A hen canvas that stops animating when its screen goes away. */
  function henView(plumageId, options) {
    const view = createHenView(plumageId, options)
    own(view.dispose)
    view.setPlumage(plumageId, `Une poule ${plumageById(plumageId).label.toLowerCase()}`)
    return view
  }

  const stage = (view) => h('div', { class: 'stage' }, view.canvas)

  function showLoading(message) {
    show(screen(card(h('p', { class: 'loading' }, message))))
  }

  function showError(message, retry) {
    show(
      screen(
        card(
          h('h2', {}, 'Un renard a rongé les câbles'),
          h('p', { class: 'lore' }, message),
          h('button', { class: 'btn btn-main', type: 'button', onclick: retry }, 'Réessayer'),
        ),
      ),
    )
  }

  function showSignedOut() {
    const error = h('p', { class: 'error', role: 'alert' })
    const button = h(
      'button',
      {
        class: 'btn btn-main',
        type: 'button',
        onclick: async () => {
          button.disabled = true
          error.textContent = ''
          try {
            await backend.signIn()
          } catch (failure) {
            error.textContent = describeAuthError(failure) ?? ''
            button.disabled = false
          }
        },
      },
      'Rejoindre la légende',
    )
    show(
      screen(
        stage(henView(DEFAULT_PLUMAGE, { scale: 10 })),
        card(
          h(
            'p',
            { class: 'lore' },
            'Il est écrit qu’une poule, un jour, retrouvera le Grain Sacré. Les anciens ne précisent pas laquelle. Ni pourquoi.',
          ),
          button,
          h('p', { class: 'note' }, 'Connexion avec Google : le même compte que La Poule Traverse.'),
          error,
        ),
      ),
    )
  }

  function showClosed(config) {
    const words = config.pret
      ? (config.message ?? 'Le Fermier a fermé les portes pour la nuit. Reviens un peu plus tard.')
      : 'Poulaterre se prépare encore : ses gardiens ne sont pas tous à leur poste. Reviens un peu plus tard.'
    show(
      screen(
        card(
          h('h2', {}, 'Le poulailler est fermé'),
          h('p', { class: 'lore' }, words),
          h('button', { class: 'btn btn-main', type: 'button', onclick: () => enter(user) }, 'Réessayer'),
          h('button', { class: 'btn btn-link', type: 'button', onclick: () => backend.signOut() }, 'Se déconnecter'),
        ),
      ),
    )
  }

  function showHen() {
    const plumage = plumageById(hen.couleur)
    const adventure = readAdventure(hen.aventure)
    const title = adventure.titre
    const place = adventure.zone.startsWith('silo') ? 'silo' : adventure.zone === 'cave' ? 'maison' : adventure.zone
    const words = WHERE[place] ?? WHERE['basse-cour']
    show(
      screen(
        stage(henView(hen.couleur, { scale: 10 })),
        card(
          h('h2', {}, `Salut à toi, ${hen.nom} !`),
          h(
            'p',
            { class: 'stats' },
            `Poule ${plumage.label.toLowerCase()} de niveau ${hen.niveau} · ${grainsLabel(hen.graines)}`,
          ),
          title ? h('p', { class: 'stats title' }, `« ${title} »`) : null,
          adventure.temps >= 60 ? h('p', { class: 'stats' }, `Temps de jeu : ${playtimeLabel(adventure.temps)}`) : null,
          h(
            'p',
            { class: 'lore' },
            words.lore,
          ),
          h(
            'button',
            { class: 'btn btn-main', type: 'button', onclick: showWorld },
            words.bouton,
          ),
          h('button', { class: 'btn', type: 'button', onclick: () => showForm(hen) }, 'Changer de nom ou de plumage'),
          h('button', { class: 'btn btn-link', type: 'button', onclick: () => backend.signOut() }, 'Se déconnecter'),
          h('p', { class: 'note' }, 'Se déconnecter ici te déconnecte aussi de La Poule Traverse.'),
        ),
      ),
    )
  }

  /** The Basse-cour, full screen; its "Poulailler" button comes back here with the hen's progress. */
  function showWorld() {
    const uid = user.uid
    let saved = { ...hen }
    const game = createGame({
      hen,
      onSave: async (progress) => {
        await backend.saveProgress(uid, progress, saved)
        saved = { ...saved, ...progress }
      },
      onLeave: (progress) => {
        hen = { ...hen, ...progress }
        showHen()
      },
      // The other hens of the zone, live (when the backend offers it).
      online: backend.joinZone
        ? { join: (zone, onChange) => backend.joinZone(uid, zone, { onChange }), serverTime: () => backend.serverTime() }
        : null,
    })
    own(game.dispose)
    show(game.element)
    game.start()
  }

  /** Hen creation (existing = null) or edit of the player's hen. */
  function showForm(existing) {
    let couleur = existing?.couleur ?? DEFAULT_PLUMAGE
    const preview = henView(couleur, { scale: 10 })

    const input = h('input', {
      id: 'nom',
      name: 'nom',
      type: 'text',
      // Room for stray spaces (tidied away on save): a too-long name gets a message, never a silent cut.
      maxlength: NAME_MAX + 8,
      autocomplete: 'off',
      autocapitalize: 'words',
      spellcheck: 'false',
      enterkeyhint: 'done',
      placeholder: 'Cocotte la Brave',
      'aria-describedby': 'nom-aide nom-erreur',
    })
    input.value = existing?.nom ?? ''
    const nameError = h('p', { class: 'error', id: 'nom-erreur', role: 'alert' })
    input.addEventListener('input', () => (nameError.textContent = ''))
    const formError = h('p', { class: 'error', role: 'alert' })

    const swatches = PLUMAGES.map((plumage) => ({
      id: plumage.id,
      button: h(
        'button',
        {
          type: 'button',
          class: 'swatch',
          'aria-pressed': String(plumage.id === couleur),
          onclick: () => pick(plumage.id),
        },
        henView(plumage.id, { scale: 3, bob: false }).canvas,
        h('span', {}, plumage.label),
      ),
    }))

    const pick = (id) => {
      couleur = id
      preview.setPlumage(id, `Une poule ${plumageById(id).label.toLowerCase()}`)
      swatches.forEach((swatch) => swatch.button.setAttribute('aria-pressed', String(swatch.id === id)))
    }

    const submit = h('button', { class: 'btn btn-main', type: 'submit' }, existing ? 'Enregistrer' : 'Éclore !')

    const onsubmit = async (event) => {
      event.preventDefault()
      const checked = checkName(input.value)
      nameError.textContent = checked.ok ? '' : checked.error
      formError.textContent = ''
      if (!checked.ok) return input.focus()
      submit.disabled = true
      try {
        const choice = { nom: checked.name, couleur }
        hen = existing ? await backend.updateHen(user.uid, existing, choice) : await backend.createHen(user.uid, choice)
        showHen()
      } catch (error) {
        if (error?.code === 'nom-pris') nameError.textContent = error.message
        else if (error?.code === 'poule-invalide') formError.textContent = error.message
        else {
          console.error(error)
          formError.textContent = 'L’enregistrement a échoué. Réessaie dans un instant.'
        }
        submit.disabled = false
      }
    }

    show(
      screen(
        stage(preview),
        h(
          'form',
          { class: 'card', novalidate: true, onsubmit },
          h('h2', {}, existing ? 'Ta poule se refait une beauté' : 'Une nouvelle poule éclot'),
          existing
            ? null
            : h('p', { class: 'lore' }, 'Les bardes chanteront ton nom. Choisis-le bien : ils ont peu de vocabulaire.'),
          h('label', { for: 'nom' }, 'Ton nom'),
          input,
          h(
            'p',
            { class: 'hint', id: 'nom-aide' },
            `${NAME_MIN} à ${NAME_MAX} caractères : lettres, chiffres, espaces, tirets.`,
          ),
          nameError,
          h(
            'fieldset',
            { class: 'plumages' },
            h('legend', {}, 'Ton plumage'),
            h(
              'div',
              { class: 'swatches' },
              swatches.map((swatch) => swatch.button),
            ),
          ),
          formError,
          submit,
          existing ? h('button', { class: 'btn btn-link', type: 'button', onclick: showHen }, 'Annuler') : null,
        ),
      ),
    )
  }

  async function enter(someone) {
    const ticket = ++visit
    user = someone
    hen = null
    if (!someone) return showSignedOut()
    showLoading('On cherche ta poule dans les registres…')
    try {
      const config = await backend.getConfig()
      if (ticket !== visit) return
      if (!config.ouvert) return showClosed(config)
      hen = await backend.loadHen(someone.uid)
      if (ticket !== visit) return
      if (hen) showHen()
      else showForm(null)
    } catch (error) {
      if (ticket !== visit) return
      console.error(error)
      showError('Impossible de lire les registres de la basse-cour. Vérifie ta connexion.', () => enter(someone))
    }
  }

  async function start() {
    showLoading('Le parchemin se déroule…')
    try {
      await backend.init()
    } catch (error) {
      console.error(error)
      // A failed download of the SDK stays failed in this page: reloading is the clean retry.
      return showError('Impossible de joindre le monde de Poulaterre. Vérifie ta connexion.', () =>
        globalThis.location.reload(),
      )
    }
    backend.onUserChanged(enter)
  }

  return { start }
}

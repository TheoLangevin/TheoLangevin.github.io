import {
  DAILY_PEOPLE,
  MAX_LEVEL,
  SKILLS,
  currentQuest,
  dailyOf,
  henStats,
  playtimeLabel,
  questProgress,
  xpForLevel,
} from '../game/progress.js'
import { journalOf } from '../game/journal.js'
import { BROODING, CHICKS, LAYING, chickKind, nextEggIn, waitLabel } from '../game/nest.js'
import { EPILOGUE, PEOPLE, giverOf, receiverOf } from '../game/quests.js'
import { h } from '../ui/dom.js'

/**
 * What sits on top of the canvas: level, health and XP, grains, the quest
 * tracker, the skill buttons, the rooster's dialogues and the big banners.
 * It reads the simulation's state on every update and only touches the page
 * when a value changed.
 */
export function createHud({ getSim, finePointer, onLeave }) {
  const sim = {
    get state() {
      return getSim().state
    },
    useSkill: (id) => getSim().useSkill(id),
    acceptQuest: () => getSim().acceptQuest(),
    turnInQuest: () => getSim().turnInQuest(),
    acceptDaily: (qui) => getSim().acceptDaily(qui),
    playtime: () => getSim().playtime(),
    brood: () => getSim().brood(),
    follow: (id) => getSim().follow(id),
    now: () => getSim().now(),
    turnInDaily: (qui) => getSim().turnInDaily(qui),
  }
  const memo = new Map()
  /** Sets a property only when it changed (the HUD updates 30 times a second). */
  const set = (key, apply, value) => {
    if (memo.get(key) === value) return
    memo.set(key, value)
    apply(value)
  }

  const chip = h('div', { class: 'world-chip' })
  const pvFill = h('span')
  const pvText = h('em')
  const xpFill = h('span')
  const xpText = h('em')
  const grains = h('div', { class: 'hud-grains' })
  const questText = h('span')
  const choreText = h('small', { class: 'hud-chore' })
  const quest = h('button', { class: 'hud-quest', type: 'button', onclick: () => showQuestDialog(null) }, questText, choreText)
  const toast = h('p', { class: 'hud-toast', role: 'status' })
  const online = h('p', { class: 'hud-online', hidden: true })
  const hint = h(
    'p',
    { class: 'world-hint' },
    finePointer
      ? 'Clique sur le sol pour marcher, sur un renard pour l’attaquer.'
      : 'Touche le sol pour marcher, un renard pour l’attaquer.',
  )
  const dialog = h('div', { class: 'hud-dialog', role: 'dialog', 'aria-modal': 'false', hidden: true })
  let banner = h('div', { class: 'world-banner', 'aria-hidden': 'true' })

  const skills = SKILLS.map((skill) => {
    const note = h('span', { class: 'skill-note' })
    const button = h(
      'button',
      {
        class: 'skill',
        type: 'button',
        title: `${skill.nom} : ${skill.texte}`,
        onclick: () => {
          const result = sim.useSkill(skill.id)
          if (!result.ok) say(result.raison)
        },
      },
      h('span', { class: 'skill-name' }, skill.court),
      note,
    )
    return { skill, button, note }
  })

  const element = h(
    'div',
    { class: 'hud' },
    h(
      'div',
      { class: 'world-top' },
      h(
        'div',
        { class: 'hud-stats' },
        chip,
        h('div', { class: 'hud-bar hud-pv' }, pvFill, pvText),
        h('div', { class: 'hud-bar hud-xp' }, xpFill, xpText),
        grains,
      ),
      h(
        'div',
        { class: 'world-buttons' },
        h('button', { class: 'btn btn-small', type: 'button', onclick: () => onLeave() }, 'Poulailler'),
        h('button', { class: 'btn btn-small', type: 'button', onclick: () => showJournal() }, 'Journal'),
        online,
      ),
    ),
    quest,
    h(
      'div',
      { class: 'hud-skills' },
      skills.map((s) => s.button),
    ),
    toast,
    banner,
    hint,
    dialog,
  )

  let toastTimer = 0
  function say(text) {
    toast.textContent = text
    toast.classList.add('shown')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => toast.classList.remove('shown'), 1800)
  }

  /** A big title in the middle of the screen, fading out. */
  function announce(title, subtitle = '') {
    const next = h('div', { class: 'world-banner', 'aria-hidden': 'true' }, h('strong', {}, title), h('span', {}, subtitle))
    banner.replaceWith(next)
    banner = next
  }

  function closeDialog() {
    dialog.hidden = true
    dialog.classList.remove('journal')
    dialog.replaceChildren()
  }

  function openDialog(title, paragraphs, buttons) {
    dialog.classList.remove('journal')
    dialog.replaceChildren(
      h('h3', {}, title),
      ...paragraphs.filter(Boolean).map((text) => h('p', {}, text)),
      h(
        'div',
        { class: 'hud-dialog-buttons' },
        buttons.map(([label, action, main]) =>
          h('button', { class: `btn ${main ? 'btn-main' : ''}`, type: 'button', onclick: action }, label),
        ),
      ),
    )
    dialog.hidden = false
  }

  const objective = (q) => `${q.objectif.n} ${q.objectif.texte}`
  const rewardText = (q) =>
    `Récompense : ${q.recompense.xp} XP, ${q.recompense.graines} graines${q.recompense.titre ? `, et le titre « ${q.recompense.titre} »` : ''}.`

  /**
   * Someone's words (`qui`: a person of the story, met in the world) or, from
   * the tracker (`qui` = null), a reminder. Only the giver offers a quest and
   * only the receiver takes it back.
   */
  /** Today's chore of someone: offer it, say how it goes, or take it back. */
  function showDaily(qui, daily) {
    const person = PEOPLE[qui]
    const { chore, etat, count, need } = daily
    const title = `Corvée du jour · ${chore.titre}`
    const reward = `Récompense : ${chore.recompense.xp} XP, ${chore.recompense.graines} graines.`
    if (etat === 'a-prendre') {
      return openDialog(
        title,
        [chore.intro, `Objectif : ${need} ${chore.texte}, aujourd’hui.`, reward],
        [
          [
            `J’accepte, ô ${person.nom}`,
            () => {
              sim.acceptDaily(qui)
              closeDialog()
            },
            true,
          ],
          ['Plus tard', closeDialog],
        ],
      )
    }
    if (etat === 'en-cours') {
      return openDialog(title, [chore.intro, `Où tu en es : ${count}/${need} ${chore.texte}.`], [['Je m’y remets', closeDialog, true]])
    }
    return openDialog(
      title,
      ['Du travail bien fait. Reviens demain : il y aura sûrement autre chose. Il y a toujours autre chose.', reward],
      [
        [
          'Recevoir la récompense',
          () => {
            sim.turnInDaily(qui)
            closeDialog()
          },
          true,
        ],
      ],
    )
  }

  function showQuestDialog(qui) {
    const { adventure } = sim.state
    const q = currentQuest(adventure)
    const close = ['Fermer', closeDialog]
    const person = qui ? PEOPLE[qui] : null

    // The story first when this person has something for it; else today's chore, if any is left.
    const storyHere =
      q && ((adventure.etat === 'a-prendre' && qui === giverOf(q)) || (adventure.etat === 'a-rendre' && qui === receiverOf(q)))
    const daily = qui ? dailyOf(adventure, qui, sim.state.today) : null
    if (!storyHere && daily && daily.etat !== 'faite') return showDaily(qui, daily)
    // When the story comes first, the chore stays one tap away.
    const choreButton =
      storyHere && (daily?.etat === 'a-prendre' || daily?.etat === 'a-rendre')
        ? [['Corvée du jour', () => showDaily(qui, daily)]]
        : []

    if (!q) {
      if (person && qui !== EPILOGUE.qui) return openDialog(person.titre, [person.repos], [close])
      return openDialog(PEOPLE[EPILOGUE.qui].titre, [EPILOGUE.texte], [close])
    }
    const giver = PEOPLE[giverOf(q)]
    const receiver = PEOPLE[receiverOf(q)]
    const { count, need } = questProgress(adventure, sim.state.hen.niveau)

    if (adventure.etat === 'a-prendre') {
      if (qui !== giverOf(q)) {
        const words = `${giver.nom} t’attend : touche-${giver.genre === 'f' ? 'la' : 'le'} pour lui parler.`
        return openDialog(person ? person.titre : q.titre, [person ? person.repos : null, words], [close])
      }
      return openDialog(
        q.titre,
        [q.intro, `Objectif : ${objective(q)}.`, rewardText(q)],
        [
          [
            `J’accepte, ô ${giver.nom}`,
            () => {
              sim.acceptQuest()
              closeDialog()
            },
            true,
          ],
          ['Plus tard', closeDialog],
          ...choreButton,
        ],
      )
    }
    if (adventure.etat === 'en-cours') {
      if (person && qui !== giverOf(q) && qui !== receiverOf(q)) return openDialog(person.titre, [person.repos], [close])
      return openDialog(
        q.titre,
        [q.intro, `Où tu en es : ${count}/${need} ${q.objectif.texte}.`],
        [['Je m’y remets', closeDialog, true]],
      )
    }
    if (qui !== receiverOf(q)) {
      return openDialog(
        person ? person.titre : q.titre,
        [person ? person.repos : null, `Quête accomplie ! Va voir ${receiver.nom} pour ta récompense.`],
        [close],
      )
    }
    return openDialog(
      q.titre,
      [q.fin, rewardText(q)],
      [
        [
          'Recevoir la récompense',
          () => {
            sim.turnInQuest()
            closeDialog()
          },
          true,
        ],
        ...choreButton,
      ],
    )
  }

  /** A page of the grimoire, a note of the Fermier or a page of his almanac, just found. */
  function showReading(kind, numero, texte) {
    const [title, button] = {
      note: [`Carnet du Fermier · note ${numero}`, 'Refermer le carnet'],
      almanach: [`Almanach du Fermier · page ${numero}`, 'Refermer l’almanach'],
      lettre: [`Courrier du Fermier · lettre ${numero}`, 'Reposer la lettre'],
    }[kind] ?? [`Grimoire du Grain Sacré · page ${numero}`, 'Refermer le grimoire']
    openDialog(title, [`« ${texte} »`], [[button, closeDialog, true]])
  }

  const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`
  /** « de Gaston », « d’Archibald ». */
  const of = (name) => (/^[AEIOUÉÈH]/.test(name) ? `d’${name}` : `de ${name}`)
  const QUEST_STATES = { 'a-prendre': 'à accepter', 'a-rendre': 'à rendre' }
  const CHORE_STATES = { 'a-prendre': 'à demander', 'a-rendre': 'à rendre' }

  /** The nest tab: eggs, the egg being brooded, the chicks and which one follows. */
  function nestBody() {
    const { adventure } = sim.state
    const now = sim.now()
    const next = nextEggIn(adventure, now)
    const act = (fn) => () => {
      const result = fn()
      if (result && !result.ok) say(result.raison)
      showJournal('nid')
    }
    return [
      h(
        'p',
        {},
        h('strong', {}, 'Œufs : '),
        `${adventure.oeufs}/${LAYING.max}`,
        h('small', {}, next === null ? ' · nid plein' : ` · prochain œuf dans ${waitLabel(next)}`),
      ),
      adventure.couvee
        ? h('p', {}, h('strong', {}, 'Un œuf couve. '), `Éclosion dans ${waitLabel(adventure.couvee.fin - now)}.`)
        : h(
            'div',
            { class: 'hud-dialog-buttons' },
            h(
              'button',
              { class: 'btn btn-main', type: 'button', onclick: act(() => sim.brood()) },
              `Couver un œuf (${waitLabel(BROODING)})`,
            ),
          ),
      h(
        'p',
        { class: 'journal-missing' },
        `Chances à l’éclosion : ${CHICKS.map((k) => `${k.nom.replace('Poussin ', '')} ${k.chance} %`).join(', ')}.`,
      ),
      adventure.poussins.length
        ? h(
            'ul',
            { class: 'journal-list journal-chicks' },
            adventure.poussins.map((p) =>
              h(
                'li',
                { class: p.id === adventure.compagnon ? 'done' : null },
                `${p.nom} `,
                h('small', {}, `${chickKind(p.type).nom.toLowerCase()} `),
                p.id === adventure.compagnon
                  ? h('button', { class: 'journal-tab', type: 'button', onclick: act(() => sim.follow(null)) }, 'Laisser au nid')
                  : h('button', { class: 'journal-tab', type: 'button', onclick: act(() => sim.follow(p.id)) }, 'Me suivre'),
              ),
            ),
          )
        : h('p', {}, 'Pas encore de poussin. Couve un œuf : il éclot en vingt minutes, même si tu fermes le jeu.'),
    ]
  }

  /** The hen's journal (game/journal.js), one tab at a time: quests, nest, grimoire, notebook, finds. */
  function showJournal(tab = 'quetes') {
    const { adventure, hen } = sim.state
    const j = journalOf(adventure, hen.niveau, sim.state.today)
    const tabs = [
      ['quetes', 'Quêtes'],
      ['nid', 'Nid'],
      j.grimoire && ['grimoire', 'Grimoire'],
      j.carnet && ['carnet', 'Carnet'],
      j.almanach && ['almanach', 'Almanach'],
      j.courrier && ['courrier', 'Courrier'],
      ['trouvailles', 'Trouvailles'],
    ].filter(Boolean)

    const readings = (book, label, word) => [
      ...book.lues.map((texte, i) => h('p', {}, h('strong', {}, `${label} ${i + 1}`), ` « ${texte} »`)),
      book.lues.length < book.total
        ? h('p', { class: 'journal-missing' }, `Encore ${plural(book.total - book.lues.length, word)} à trouver ${book.ou}.`)
        : h('p', { class: 'journal-missing' }, 'Tout est lu. Ou presque : il y a toujours une suite.'),
    ]

    let body
    if (tab === 'nid') body = nestBody()
    else if (tab === 'grimoire' && j.grimoire) body = readings(j.grimoire, 'Page', 'page')
    else if (tab === 'carnet' && j.carnet) body = readings(j.carnet, 'Note', 'note')
    else if (tab === 'almanach' && j.almanach) body = readings(j.almanach, 'Page', 'page')
    else if (tab === 'courrier' && j.courrier) body = readings(j.courrier, 'Lettre', 'lettre')
    else if (tab === 'trouvailles') {
      body = [
        h(
          'ul',
          { class: 'journal-list' },
          j.trouvailles.map((f) =>
            h('li', { class: f.trouvees >= f.total ? 'done' : null }, `${f.nom} : ${f.trouvees}/${f.total}`, h('small', {}, ` ${f.ou}`)),
          ),
          j.lieux.map((l) => h('li', { class: l.atteint ? 'done' : null }, l.nom, h('small', {}, l.atteint ? ' atteint' : ' pas encore atteint'))),
        ),
      ]
    } else {
      body = [
        h('p', {}, h('strong', {}, 'Temps de jeu : '), playtimeLabel(sim.playtime())),
        j.titres.length ? h('p', {}, h('strong', {}, 'Titres : '), j.titres.map((t) => `« ${t} »`).join(', ')) : null,
        ...j.chapitres.map((chapter) =>
          h(
            'section',
            { class: 'journal-chapter' },
            h('h4', {}, `${chapter.numero} · ${chapter.titre}`),
            h(
              'ul',
              { class: 'journal-list' },
              chapter.quetes.map((q) =>
                h(
                  'li',
                  { class: q.etat === 'faite' ? 'done' : 'current' },
                  q.titre,
                  q.etat === 'faite' ? null : h('small', {}, ` ${q.progres ?? QUEST_STATES[q.etat]}`),
                ),
              ),
              chapter.inconnues > 0 ? h('li', { class: 'unknown' }, `${plural(chapter.inconnues, 'quête')} à découvrir`) : null,
            ),
          ),
        ),
        currentQuest(adventure) ? null : h('p', { class: 'journal-missing' }, 'Suite au prochain chapitre.'),
        j.corvees.length
          ? h(
              'section',
              { class: 'journal-chapter' },
              h('h4', {}, 'Corvées du jour'),
              h(
                'ul',
                { class: 'journal-list' },
                j.corvees.map((c) =>
                  h(
                    'li',
                    { class: c.etat === 'faite' ? 'done' : 'current' },
                    `${c.qui} · ${c.titre}`,
                    h('small', {}, ` ${c.etat === 'faite' ? 'faite, à demain' : (c.progres ?? CHORE_STATES[c.etat])}`),
                  ),
                ),
              ),
            )
          : null,
      ]
    }

    dialog.replaceChildren(
      h('h3', {}, `Journal de ${hen.nom}`),
      h(
        'div',
        { class: 'journal-tabs', role: 'tablist' },
        tabs.map(([id, label]) =>
          h(
            'button',
            {
              class: `journal-tab${id === tab ? ' active' : ''}`,
              type: 'button',
              role: 'tab',
              'aria-selected': String(id === tab),
              onclick: () => showJournal(id),
            },
            label,
          ),
        ),
      ),
      h('div', { class: 'journal-body' }, body),
      h('div', { class: 'hud-dialog-buttons' }, h('button', { class: 'btn btn-main', type: 'button', onclick: closeDialog }, 'Refermer le journal')),
    )
    dialog.classList.add('journal')
    dialog.hidden = false
  }

  function update() {
    const { state } = sim
    const hen = state.hen
    const { pvMax } = henStats(hen.niveau)
    const pv = Math.ceil(hen.pv)
    set('chip', () => chip.replaceChildren(h('strong', {}, `Niv. ${hen.niveau}`), ` ${hen.nom}`), `${hen.niveau}|${hen.nom}`)
    set('pv', (v) => (pvText.textContent = v), `PV ${pv}/${pvMax}`)
    set('pvFill', (v) => {
      pvFill.style.width = `${v}%`
      pvFill.dataset.level = v > 50 ? 'ok' : v > 25 ? 'bas' : 'critique'
    }, Math.round((100 * pv) / pvMax))
    const floor = xpForLevel(hen.niveau)
    const ceiling = xpForLevel(hen.niveau + 1)
    const max = hen.niveau >= MAX_LEVEL
    set('xp', (v) => (xpText.textContent = v), max ? 'XP max' : `XP ${hen.xp - floor}/${ceiling - floor}`)
    set('xpFill', (v) => (xpFill.style.width = `${v}%`), max ? 100 : Math.floor((100 * (hen.xp - floor)) / (ceiling - floor)))
    const eggs = state.adventure.oeufs
    set('grains', (v) => (grains.textContent = v), eggs ? `Graines : ${hen.graines} · Œufs : ${eggs}` : `Graines : ${hen.graines}`)

    const adventure = state.adventure
    const q = currentQuest(adventure)
    let story
    if (!q) story = adventure.titre ? `Suite au prochain chapitre · ${adventure.titre}` : 'Suite au prochain chapitre'
    else if (adventure.etat === 'a-prendre') story = `! ${PEOPLE[giverOf(q)].nom} a une quête pour toi`
    else if (adventure.etat === 'a-rendre') story = `? ${q.titre} : va voir ${PEOPLE[receiverOf(q)].nom}`
    else {
      const { count, need } = questProgress(adventure, hen.niveau)
      story = `${q.titre} · ${count}/${need} ${q.objectif.texte}`
    }
    // Chores taken today, under the story: the first one, and how many more.
    const chores = DAILY_PEOPLE.map((id) => [id, dailyOf(adventure, id, state.today)]).filter(
      ([, d]) => d && (d.etat === 'en-cours' || d.etat === 'a-rendre'),
    )
    let chore = ''
    if (chores.length) {
      const [id, d] = chores[0]
      chore =
        d.etat === 'a-rendre'
          ? `? Corvée ${of(PEOPLE[id].nom)} : va ${PEOPLE[id].genre === 'f' ? 'la' : 'le'} voir`
          : `Corvée ${of(PEOPLE[id].nom)} · ${d.count}/${d.need} ${d.chore.texte}`
      if (chores.length > 1) chore += ` (+${chores.length - 1})`
    }
    set('quest', (v) => (questText.textContent = v), story)
    set('chore', (v) => {
      choreText.textContent = v
      choreText.hidden = !v
    }, chore)
    set('questState', (v) => (quest.dataset.state = v), q ? adventure.etat : 'fini')

    for (const { skill, button, note } of skills) {
      const locked = hen.niveau < skill.niveau
      const wait = Math.max(0, state.cooldowns[skill.id] - state.time)
      set(`${skill.id}-locked`, (v) => button.classList.toggle('locked', v), locked)
      set(`${skill.id}-note`, (v) => (note.textContent = v), locked ? `niv. ${skill.niveau}` : skill.cout ? `${skill.cout} gr.` : '')
      set(`${skill.id}-cd`, (v) => button.style.setProperty('--cd', v), locked ? 0 : Math.round((wait / skill.recharge) * 40) / 40)
      set(`${skill.id}-poor`, (v) => button.classList.toggle('poor', v), !locked && hen.graines < skill.cout)
    }
  }

  return {
    element,
    update,
    say,
    announce,
    showQuestDialog,
    showReading,
    showJournal,
    /** How many other hens are in the zone right now. */
    setOnline: (n) =>
      set('online', (v) => {
        online.hidden = v === 0
        online.textContent = v === 1 ? '+1 poule ici' : `+${v} poules ici`
      }, n),
    closeDialog,
    /** True while a dialogue is open: the world waits for the player to read. */
    isReading: () => !dialog.hidden,
    hideHint: () => hint.classList.add('done'),
    dispose: () => clearTimeout(toastTimer),
  }
}

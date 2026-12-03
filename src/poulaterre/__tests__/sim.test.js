import { describe, expect, it } from 'vitest'
import { QUESTS } from '../game/quests.js'
import { dailyOf, newAdventure, readAdventure, xpForLevel } from '../game/progress.js'
import { createSim } from '../world/sim.js'
import { createTileMap } from '../world/tileMap.js'

/** A small yard: spawn s, rooster V, grain pile g, fox cub f, golden feather *, Goupil G, an exit >. */
const yard = createTileMap({
  id: 'cour-de-test',
  creatures: { f: 'renardeau', G: 'goupil' },
  people: { V: 'archibald' },
  piles: { g: { compte: 'tas', graines: [1, 2], xp: 3, sprite: 'graines' } },
  finds: { '*': { type: 'plume', prefix: 'p' } },
  exits: { '>': { vers: 'ailleurs', panneau: 'Ailleurs' } },
  rows: [
    'TTTTTTTTTTTT',
    'T.s..g.....T',
    'T.V.......>T',
    'T....f.....T',
    'T*.........T',
    'T..........T',
    'T........G.T',
    'TTTTTTTTTTTT',
  ],
})

/** A small field: spawn s, Mémé Pintade M, a page p, a place X, a rat r. */
const field = createTileMap({
  id: 'champ-de-test',
  creatures: { r: 'rat' },
  people: { M: 'pintade' },
  piles: {},
  finds: { p: { type: 'page', prefix: 'g' } },
  places: { X: 'coeur' },
  rows: ['TTTTTTTTTT', 'Ts.M....pT', 'T........T', 'T......X.T', 'T.r......T', 'TTTTTTTTTT'],
})

const start = ({ xp = 0, graines = 0, adventure = newAdventure(), map = yard, canLeave } = {}) =>
  createSim({ map, hen: { nom: 'Cocotte', xp, graines }, adventure: { ...adventure, zone: map.zone.id }, rng: () => 0.5, canLeave })

/** Runs the simulation for `seconds`, collecting its events. */
function run(sim, seconds, until = () => false) {
  const events = []
  for (let t = 0; t < seconds; t += 0.05) {
    sim.update(0.05)
    events.push(...sim.drainEvents())
    if (until()) break
  }
  return events
}

const cub = (sim) => sim.state.creatures.find((c) => c.kind === 'renardeau')

describe('playing a zone alone', () => {
  it('pecks a grain pile: grains and XP, then the pile needs time to grow back', () => {
    const sim = start()
    sim.tap({ x: 5.5, y: 1.5 })
    run(sim, 3)
    expect(sim.state.hen).toMatchObject({ graines: 2, xp: 3 })
    expect(sim.state.adventure.totaux.tas).toBe(1)
    expect(sim.state.piles[0].readyAt).toBeGreaterThan(sim.state.time)
  })

  it('beats a fox cub it attacks, and the cub comes back later', () => {
    const sim = start()
    const fox = cub(sim)
    sim.tap({ x: fox.walker.state.x, y: fox.walker.state.y - 0.3 })
    run(sim, 20, () => fox.mode === 'mort')
    expect(fox.mode).toBe('mort')
    expect(sim.state.hen.xp).toBe(12)
    expect(sim.state.adventure.totaux.renardeaux).toBe(1)
    expect(sim.state.hen.pv).toBeGreaterThan(0)
    run(sim, 25)
    expect(fox.mode).not.toBe('mort')
  })

  it('gets caught by Goupil when wandering too close, faints, and wakes up at the spawn', () => {
    const sim = start()
    sim.tap({ x: 7.5, y: 5.5 })
    const types = run(sim, 30).map((e) => e.type)
    expect(types).toContain('aggro')
    expect(types).toContain('evanouie')
    expect(types).toContain('reveil')
    expect(sim.state.hen.walker.state).toMatchObject({ x: 2.5, y: 1.5 })
  })

  it('levels up when the XP is there, healing fully', () => {
    const sim = start({ xp: 29 })
    sim.tap({ x: 5.5, y: 1.5 })
    const events = run(sim, 3)
    expect(events).toContainEqual({ type: 'niveau', niveau: 2 })
    expect(sim.state.hen.niveau).toBe(2)
    expect(sim.state.hen.pv).toBe(26)
  })

  it('throws an exploding egg at a foe once level 2, for 3 grains', () => {
    expect(start().useSkill('oeuf')).toEqual({ ok: false, raison: 'Débloqué au niveau 2.' })
    expect(start({ xp: 30 }).useSkill('oeuf')).toEqual({ ok: false, raison: 'Il faut 3 graines.' })
    const sim = start({ xp: 30, graines: 5 })
    expect(sim.useSkill('oeuf')).toEqual({ ok: true })
    expect(sim.state.hen.graines).toBe(2)
    expect(sim.useSkill('oeuf').ok).toBe(false)
    run(sim, 1)
    expect(cub(sim).mode).toBe('mort')
    expect(sim.state.adventure.totaux.oeufs).toBe(1)
  })

  it('picks up a golden feather by walking onto it', () => {
    const sim = start()
    sim.tap({ x: 1.5, y: 4.5 })
    const events = run(sim, 3)
    expect(events.map((e) => e.type)).toContain('plume')
    expect(sim.state.adventure.plumes).toEqual(['p1'])
    expect(sim.state.finds[0].taken).toBe(true)
  })

  it('talks to the rooster, takes his quest and hands it in', () => {
    const sim = start()
    sim.tap({ x: 2.5, y: 2.2 })
    expect(sim.drainEvents()).toContainEqual({ type: 'dialogue', qui: 'archibald' })
    sim.acceptQuest()
    expect(sim.state.adventure.etat).toBe('en-cours')
    for (let i = 0; i < 5; i++) {
      sim.tap({ x: 5.5, y: 1.5 })
      run(sim, 28)
    }
    expect(sim.state.adventure.etat).toBe('a-rendre')
    const xp = sim.state.hen.xp
    expect(sim.turnInQuest()).toEqual({ xp: 20, graines: 5 })
    expect(sim.state.hen.xp).toBe(xp + 20)
    expect(sim.state.adventure.quete).toBe(1)
  })

  it('saves the zone and the tile where the hen stands, and starts there next time', () => {
    const sim = start()
    sim.tap({ x: 8.5, y: 4.5 })
    run(sim, 4)
    const saved = sim.snapshot()
    expect(saved).toMatchObject({ niveau: 1, xp: 0, graines: 0 })
    expect(readAdventure(saved.aventure)).toMatchObject({ zone: 'cour-de-test', pos: { x: 8, y: 4 } })
    const again = start({ adventure: readAdventure(saved.aventure) })
    expect(again.state.hen.walker.state).toMatchObject({ x: 8.5, y: 4.5 })
  })
})

describe('exits', () => {
  it('turn the hen back while closed, saying why', () => {
    const sim = start({ canLeave: () => ({ ok: false, raison: 'Fermé.' }) })
    sim.tap({ x: 10.5, y: 2.5 })
    const events = run(sim, 5)
    expect(events).toContainEqual({ type: 'sortie-fermee', raison: 'Fermé.' })
    expect(events.map((e) => e.type)).not.toContain('sortie')
    expect(Math.floor(sim.state.hen.walker.state.x)).toBeLessThan(10)
  })

  it('let the hen through once open', () => {
    const sim = start()
    sim.tap({ x: 10.5, y: 2.5 })
    const events = run(sim, 5)
    expect(events).toContainEqual({ type: 'sortie', vers: 'ailleurs' })
    expect(readAdventure(sim.snapshot().aventure).pos.x).toBeLessThan(10)
  })
})

describe('the Champs de Maïs, in small', () => {
  it('meeting Mémé Pintade completes the quest that sends the hen to her', () => {
    const quete = QUESTS.findIndex((q) => q.id === 'au-dela-du-portail')
    const sim = start({ map: field, adventure: { ...newAdventure(), quete, etat: 'en-cours' }, xp: 600 })
    sim.tap({ x: 3.5, y: 1.2 })
    const events = [...sim.drainEvents(), ...run(sim, 2)]
    expect(events).toContainEqual({ type: 'dialogue', qui: 'pintade' })
    expect(sim.state.adventure.etat).toBe('a-rendre')
    sim.turnInQuest()
    expect(sim.state.adventure.quete).toBe(quete + 1)
  })

  it('finds a page of the grimoire and reads it in story order', () => {
    const sim = start({ map: field })
    sim.tap({ x: 8.5, y: 1.5 })
    const page = run(sim, 4).find((e) => e.type === 'page')
    expect(page).toMatchObject({ numero: 1 })
    expect(page.texte).toContain('Au commencement')
    expect(sim.state.adventure.pages).toEqual(['g1'])
  })

  it('reaches the heart of the maze', () => {
    const sim = start({ map: field })
    sim.tap({ x: 7.5, y: 3.5 })
    run(sim, 4)
    expect(sim.state.adventure.lieux).toEqual(['coeur'])
  })

  it('fights a field rat, which hits harder than a fox cub', () => {
    const sim = start({ map: field, xp: 520 })
    const rat = sim.state.creatures[0]
    sim.tap({ x: rat.walker.state.x, y: rat.walker.state.y - 0.3 })
    run(sim, 20, () => rat.mode === 'mort')
    expect(rat.mode).toBe('mort')
    expect(sim.state.adventure.totaux.rats).toBe(1)
    expect(sim.state.hen.pv).toBeLessThan(sim.stats().pvMax)
  })
})

/** A small cellar of the Silo: spawn s, two levers L, a grille | before a ladder U, a note n. */
const cellar = () =>
  createTileMap({
    id: 'cave-de-test',
    sol: 'plancher',
    finds: { n: { type: 'note', prefix: 'nt' } },
    exits: { U: { vers: 'ailleurs', panneau: 'Haut' } },
    rows: ['WWWWWWWWWW', 'WWWWUWWWWW', 'WWWW|WWWWW', 'WL.......W', 'W.s....n.W', 'W.......LW', 'WWWWWWWWWW'],
  })

/** A floury arena: two grey mice y, Dame Fouine F far away. */
const arena = () =>
  createTileMap({
    id: 'arene-de-test',
    sol: 'plancher',
    creatures: { y: 'souris', F: 'fouine' },
    rows: ['WWWWWWWWWWWWWW', 'W............W', 'W.s.y........W', 'W...y........W', 'W..........F.W', 'WWWWWWWWWWWWWW'],
  })

describe('the Silo, in small', () => {
  it('lifts the grille once every lever is pulled, and remembers it', () => {
    const map = cellar()
    const sim = start({ map })
    expect(sim.state.grillesOpen).toBe(false)
    expect(map.walkable(4, 2)).toBe(false)
    sim.tap({ x: 1.5, y: 3.3 })
    expect(sim.drainEvents()).toContainEqual({ type: 'levier', restants: 1 })
    sim.tap({ x: 8.5, y: 5.3 })
    const events = run(sim, 5)
    expect(events).toContainEqual({ type: 'levier', restants: 0 })
    expect(events).toContainEqual({ type: 'grilles' })
    expect(map.walkable(4, 2)).toBe(true)
    expect(sim.state.adventure.leviers).toEqual(['cave-de-test:l1', 'cave-de-test:l2'])

    const again = start({ map: cellar(), adventure: readAdventure(sim.snapshot().aventure) })
    expect(again.state.grillesOpen).toBe(true)
    expect(again.map.walkable(4, 2)).toBe(true)
  })

  it('reads the notes of the Fermier in story order', () => {
    const sim = start({ map: cellar() })
    sim.tap({ x: 7.5, y: 4.5 })
    const note = run(sim, 4).find((e) => e.type === 'note')
    expect(note).toMatchObject({ numero: 1 })
    expect(note.texte).toContain('Lundi')
    expect(sim.state.adventure.notes).toEqual(['nt1'])
  })

  it('spins a Tornade de plumes once level 12, hitting every foe around for 4 grains', () => {
    expect(start({ map: arena(), xp: xpForLevel(11), graines: 9 }).useSkill('tornade')).toEqual({
      ok: false,
      raison: 'Débloqué au niveau 12.',
    })
    const sim = start({ map: arena(), xp: xpForLevel(12), graines: 9 })
    expect(sim.useSkill('tornade')).toEqual({ ok: false, raison: 'Aucun ennemi autour de toi.' })
    expect(sim.state.hen.graines).toBe(9)
    sim.state.hen.walker.place(3.6, 3)
    expect(sim.useSkill('tornade')).toEqual({ ok: true })
    expect(sim.state.hen.graines).toBe(5)
    const mice = sim.state.creatures.filter((c) => c.kind === 'souris')
    expect(mice.map((m) => m.pv)).toEqual([48 - 25, 48 - 25])
    expect(sim.state.blasts.map((b) => b.kind)).toContain('tornade')
  })

  it('makes Dame Fouine strike faster once below half her health', () => {
    const sim = start({ map: arena(), xp: xpForLevel(15) })
    const fouine = sim.state.creatures.find((c) => c.kind === 'fouine')
    for (const mouse of sim.state.creatures.filter((c) => c.kind === 'souris')) Object.assign(mouse, { mode: 'mort', respawnAt: 1e9 })
    sim.state.hen.pv = 10_000
    sim.tap({ x: fouine.walker.state.x, y: fouine.walker.state.y - 0.3 })
    const events = run(sim, 30, () => fouine.enraged)
    expect(events).toContainEqual({ type: 'rage', kind: 'fouine' })
    expect(fouine.pv).toBeLessThan(260)
    const hit = sim.state.hen.hurtAt
    run(sim, 3, () => sim.state.hen.hurtAt !== hit)
    expect(fouine.attackAt - sim.state.hen.hurtAt).toBeCloseTo(fouine.spec.rage.cadence)
  })
})

/** The Grand-Duc's oak, in small: the Grand-Duc I near the hen. */
const oak = () =>
  createTileMap({
    id: 'chene-de-test',
    creatures: { I: 'grandduc' },
    rows: ['TTTTTTTTTTTT', 'T..........T', 'T.s........T', 'T....I.....T', 'T..........T', 'T..........T', 'TTTTTTTTTTTT'],
  })

describe('the Grand-Duc', () => {
  const engage = (sim) => {
    const duc = sim.state.creatures[0]
    sim.state.hen.pv = 10_000
    sim.tap({ x: duc.walker.state.x, y: duc.walker.state.y - 0.3 })
    return duc
  }

  it('flies up every few seconds, out of reach, and falls where the hen stood', () => {
    const sim = start({ map: oak(), xp: xpForLevel(18) })
    const duc = engage(sim)
    const events = run(sim, 10, () => Boolean(duc.dive))
    expect(events.map((e) => e.type)).toContain('plongeon')
    const target = { x: duc.dive.x, y: duc.dive.y }
    expect(sim.useSkill('tornade').ok).toBe(false)
    expect(sim.state.hen.target?.id).toBe(duc.id) // still her target, but she cannot peck the air
    const [pv, his] = [sim.state.hen.pv, duc.pv]
    const landing = run(sim, 3, () => !duc.dive)
    expect(duc.pv).toBe(his)
    expect(landing).toContainEqual({ type: 'atterrissage', kind: 'grandduc', touche: true })
    expect(sim.state.hen.pv).toBe(pv - duc.spec.plongeon.degats)
    expect(duc.walker.state).toMatchObject(target)
  })

  it('misses a hen who steps out of his shadow', () => {
    const sim = start({ map: oak(), xp: xpForLevel(18) })
    const duc = engage(sim)
    run(sim, 10, () => Boolean(duc.dive))
    const me = sim.state.hen.walker.state
    sim.tap({ x: me.x < 6 ? me.x + 3.5 : me.x - 3.5, y: me.y })
    const landing = run(sim, 3, () => !duc.dive)
    expect(landing).toContainEqual({ type: 'atterrissage', kind: 'grandduc', touche: false })
  })
})

describe('daily chores, in a zone', () => {
  const adventure = { ...newAdventure(), quete: 1, rencontres: ['archibald'] }
  // A day when Archibald asks for grain piles (his chore changes with the date).
  const day = Array.from({ length: 28 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`).find(
    (d) => dailyOf(adventure, 'archibald', d).chore.type === 'tas',
  )

  it('are taken, counted in the world, said when done, and handed in for a reward', () => {
    const sim = createSim({ map: yard, hen: { nom: 'Cocotte', xp: 0, graines: 0 }, adventure, rng: () => 0.5, today: day })
    expect(sim.state.today).toBe(day)
    sim.acceptDaily('archibald')
    expect(sim.state.adventure.jour.quetes.archibald.etat).toBe('en-cours')
    const events = []
    for (let i = 0; i < 8; i++) {
      sim.tap({ x: 5.5, y: 1.5 })
      events.push(...run(sim, 27))
    }
    expect(events).toContainEqual({ type: 'corvee-prete', qui: 'archibald' })
    const xp = sim.state.hen.xp
    expect(sim.turnInDaily('archibald')).toEqual({ xp: 70, graines: 20 })
    expect(sim.drainEvents().map((e) => e.type)).toContain('corvee-finie')
    expect(sim.state.hen.xp).toBe(xp + 70)
    expect(sim.turnInDaily('archibald')).toBeNull()
  })
})

describe('play time, in a zone', () => {
  it('counts on screen and saves whole minutes on top of what was played before', () => {
    const sim = start({ adventure: { ...newAdventure(), temps: 600 } })
    sim.countTime(59)
    expect(readAdventure(sim.snapshot().aventure).temps).toBe(600)
    sim.countTime(2)
    expect(readAdventure(sim.snapshot().aventure).temps).toBe(660)
    expect(sim.playtime()).toBe(661)
  })
})

/** A small hall: spawn s, a basket 3, and the Fermier walking from the west to the east and back. */
const hall = () =>
  createTileMap({
    id: 'hall-de-test',
    sol: 'plancher',
    decor: 'maison',
    cachettes: '3',
    fermier: { chemin: [[2, 3], [10, 3]], vitesse: 1.7, vue: 3.2, angle: 80, pause: 1 },
    rows: ['WWWWWWWWWWWWW', 'W.s.........W', 'W...........W', 'W...........W', 'W......3....W', 'WWWWWWWWWWWWW'],
  })

describe('the Fermier on his rounds', () => {
  it('puts a hen he sees back at the front door', () => {
    const sim = start({ map: hall() })
    sim.state.hen.walker.place(9.5, 3.5) // right on his way east
    const events = run(sim, 12, () => sim.state.fermier.caughtAt > 0)
    expect(events.map((e) => e.type)).toContain('attrapee')
    expect(sim.state.hen.walker.state).toMatchObject({ x: 2.5, y: 1.5 })
  })

  it('walks past a hen hidden in a basket', () => {
    const sim = start({ map: hall() })
    sim.state.hen.walker.place(7.5, 4.5)
    const events = run(sim, 20)
    expect(sim.state.hen.hidden).toBe(true)
    expect(events.map((e) => e.type)).not.toContain('attrapee')
  })

  it('does not see behind him', () => {
    const sim = start({ map: hall() })
    const f = sim.state.fermier
    f.dir = { x: 1, y: 0 }
    f.walker.place(6.5, 3.5)
    f.waitUntil = 1e9 // he stays put, looking east
    sim.state.hen.walker.place(3.5, 3.5)
    expect(run(sim, 3).map((e) => e.type)).not.toContain('attrapee')
    sim.state.hen.walker.place(8.5, 3.5)
    expect(run(sim, 1).map((e) => e.type)).toContain('attrapee')
  })
})

describe('the nest, in a zone', () => {
  const t0 = Date.UTC(2026, 11, 3, 12)

  it('says what was laid while the player was away, and broods an egg', () => {
    let clock = t0 + 95 * 60 * 1000
    const sim = createSim({
      map: yard,
      hen: { nom: 'Cocotte', xp: 0, graines: 0 },
      adventure: { ...newAdventure(), zone: 'cour-de-test', ponte: t0 },
      rng: () => 0.5,
      now: () => clock,
    })
    expect(sim.drainEvents()).toContainEqual({ type: 'ponte', pondus: 3 })
    expect(sim.brood()).toEqual({ ok: true })
    expect(sim.state.adventure.oeufs).toBe(2)
    clock += 21 * 60 * 1000
    const events = run(sim, 6)
    const born = events.find((e) => e.type === 'eclosion')
    expect(born.poussin).toMatchObject({ id: 'c1' })
    expect(sim.state.poussin).toMatchObject({ id: 'c1' })
  })

  it('has the chick follow the hen and peck at her foe', () => {
    const chick = { id: 'c1', type: 'jaune', nom: 'Pioupiou' }
    const adventure = { ...newAdventure(), ponte: t0, poussins: [chick], compagnon: 'c1' }
    const sim = start({ adventure })
    expect(sim.state.poussin).toMatchObject({ nom: 'Pioupiou' })
    const fox = cub(sim)
    sim.tap({ x: fox.walker.state.x, y: fox.walker.state.y - 0.3 })
    run(sim, 20, () => fox.mode === 'mort')
    expect(fox.mode).toBe('mort')
    expect(sim.state.poussin.strikeAt).toBeGreaterThan(0)
    sim.follow(null)
    expect(sim.state.poussin).toBeNull()
    expect(sim.state.adventure.compagnon).toBeNull()
  })
})

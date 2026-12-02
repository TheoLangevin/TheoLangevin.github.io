import { describe, expect, it } from 'vitest'
import { newAdventure, readAdventure } from '../game/progress.js'
import { createSim } from '../world/sim.js'
import { createTileMap } from '../world/tileMap.js'

/** A small yard: spawn s, rooster V, grain pile g, fox cub f, golden feather *, Goupil G. */
const yard = createTileMap({
  rows: [
    'TTTTTTTTTTTT',
    'T.s..g.....T',
    'T.V........T',
    'T....f.....T',
    'T*.........T',
    'T..........T',
    'T........G.T',
    'TTTTTTTTTTTT',
  ],
})

const start = ({ xp = 0, graines = 0, adventure = newAdventure() } = {}) =>
  createSim({ map: yard, hen: { nom: 'Cocotte', xp, graines }, adventure, rng: () => 0.5 })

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

describe('playing the Basse-cour alone', () => {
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
    const cub = sim.state.foxes.find((f) => f.kind === 'renardeau')
    sim.tap({ x: cub.walker.state.x, y: cub.walker.state.y - 0.3 })
    run(sim, 20, () => cub.mode === 'mort')
    expect(cub.mode).toBe('mort')
    expect(sim.state.hen.xp).toBe(12)
    expect(sim.state.adventure.totaux.renardeaux).toBe(1)
    expect(sim.state.hen.pv).toBeGreaterThan(0)
    run(sim, 25)
    expect(cub.mode).not.toBe('mort')
  })

  it('gets caught by Goupil when wandering too close, faints, and wakes up at the henhouse', () => {
    const sim = start()
    sim.tap({ x: 7.5, y: 5.5 })
    const events = run(sim, 30)
    const types = events.map((e) => e.type)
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

  it('throws an exploding egg at a fox once level 2, for 3 grains', () => {
    expect(start().useSkill('oeuf')).toEqual({ ok: false, raison: 'Débloqué au niveau 2.' })
    expect(start({ xp: 30 }).useSkill('oeuf')).toEqual({ ok: false, raison: 'Il faut 3 graines.' })
    const sim = start({ xp: 30, graines: 5 })
    expect(sim.useSkill('oeuf')).toEqual({ ok: true })
    expect(sim.state.hen.graines).toBe(2)
    expect(sim.useSkill('oeuf').ok).toBe(false)
    run(sim, 1)
    expect(sim.state.foxes.find((f) => f.kind === 'renardeau').mode).toBe('mort')
    expect(sim.state.adventure.totaux.oeufs).toBe(1)
  })

  it('picks up a golden feather by walking onto it', () => {
    const sim = start()
    sim.tap({ x: 1.5, y: 4.5 })
    const events = run(sim, 3)
    expect(events.map((e) => e.type)).toContain('plume')
    expect(sim.state.adventure.plumes).toEqual(['p1'])
    expect(sim.state.feathers[0].taken).toBe(true)
  })

  it('talks to the rooster, takes his quest and hands it in', () => {
    const sim = start({ adventure: { ...newAdventure(), totaux: { ...newAdventure().totaux, tas: 0 } } })
    sim.tap({ x: 2.5, y: 2.2 })
    expect(sim.drainEvents().map((e) => e.type)).toContain('dialogue')
    sim.acceptQuest()
    expect(sim.state.adventure.etat).toBe('en-cours')
    // Five piles: the one pile of this yard, five times over.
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

  it('saves where the hen stands, and starts there next time', () => {
    const sim = start()
    sim.tap({ x: 8.5, y: 4.5 })
    run(sim, 4)
    const saved = sim.snapshot()
    expect(saved).toMatchObject({ niveau: 1, xp: 0, graines: 0 })
    expect(readAdventure(saved.aventure).pos).toEqual({ x: 8, y: 4 })
    const again = start({ adventure: readAdventure(saved.aventure) })
    expect(again.state.hen.walker.state).toMatchObject({ x: 8.5, y: 4.5 })
  })
})

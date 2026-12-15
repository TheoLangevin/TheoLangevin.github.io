import { expect, it as test } from 'vitest'
import { COUNTER, FROST, STARS_PER, TIDE, VEIN, WORLDS, WORLD_STEPS } from '../config/worlds.js'
import * as c from './coop.js'
import * as f from './farm.js'
import * as w from './worlds.js'

const NOW = Date.UTC(2026, 11, 7, 12)

/** Every world open, each with `lifetime` produced and a few buildings. */
function allOpen(lifetime = 1e12) {
  let s = { ...c.freshCoop(NOW), eggs: 1e26, grain: 1e6 }
  for (const world of WORLDS) s = w.openPortal(s, world.id)
  const worlds = {}
  for (const world of WORLDS) worlds[world.id] = { ...s.worlds[world.id], amount: lifetime, lifetime, buildings: { [world.buildings[0].id]: 10 } }
  return { ...s, eggs: 0, worlds }
}

test('mondes : six mondes, chacun son bonus de ferme qui grandit avec lui', () => {
  expect(WORLDS.length).toBe(6)
  expect(new Set(WORLDS.map((x) => x.perk.key)).size).toBe(6)
  const s = allOpen(1e12)
  expect(w.worldLevel(s, 'island')).toBe(12)
  expect(Math.abs(w.perkOf(s, 'island') - 0.6) < 1e-9).toBe(true)
  // capped
  expect(w.perkOf(allOpen(1e40), 'desert')).toBe(0.2)
  expect(c.validCoop(s)).toBe(true)
})

test('mondes : le Désert fait baisser le prix des bâtiments, l’Île renforce le toucher', () => {
  const base = { ...c.freshCoop(NOW), eggs: 1e6 }
  const s = { ...allOpen(1e10), eggs: 1e6 }
  expect(c.buildingCost('nest', 0, s)).toBe(Math.ceil(c.buildingCost('nest', 0) * 0.9))
  expect(c.buyBuildings(s, 'nest', 10).eggs > c.buyBuildings(base, 'nest', 10).eggs).toBe(true)
  expect(c.tapValue(s, NOW) / c.tapValue(base, NOW)).toBe(1.5)
})

test('mondes : la Cité booste les bâtiments avec gérante, la Nébuleuse les plumes', () => {
  const s = { ...allOpen(1e10), buildings: { nest: 30 }, managers: { nest: true } }
  const off = { ...s, managers: { nest: false } }
  expect(Math.abs(c.buildingPps(s, 'nest') / c.buildingPps(off, 'nest') - 1.3) < 1e-9).toBe(true)
  const rich = { ...s, lifetime: 1e15, total: 1e15 }
  expect(c.featherGain(rich) > c.featherGain({ ...rich, worlds: {} })).toBe(true)
  expect(c.nextFeatherAt(rich) > rich.lifetime).toBe(true)
})

test('marées : la production de l’île triple à marée haute', () => {
  const s = allOpen(1e6)
  const high = Math.ceil(NOW / 1000 / TIDE.every) * TIDE.every * 1000 + 1000
  const low = high + (TIDE.high + 60) * 1000
  expect(w.tideOn(high)).toBe(true)
  expect(w.tideOn(low)).toBe(false)
  const a = w.advanceWorlds(s, 10, 1, high).worlds.island.amount - s.worlds.island.amount
  const b = w.advanceWorlds(s, 10, 1, low).worlds.island.amount - s.worlds.island.amount
  expect(Math.abs(a / b - TIDE.factor) < 1e-9).toBe(true)
})

test('givre : une part gèle, briser la glace rapporte le double', () => {
  const s = allOpen(1e6)
  const pps = w.worldPps(s, 'pole')
  const next = w.advanceWorlds(s, 100, 1, NOW)
  expect(Math.abs(w.iceOf(next) - pps * 100 * FROST.share) < 1e-6).toBe(true)
  const broken = w.breakIce(next)
  expect(Math.abs(broken.gained - w.iceOf(next) * 2) < 1e-6).toBe(true)
  expect(w.iceOf(broken.coop)).toBe(0)
  expect(w.breakIce(broken.coop)).toBe(null)
  // never more ice than the cap
  expect(w.iceOf(w.advanceWorlds(s, 1e7, 1, NOW)) <= w.iceCap(s) + 1e-6).toBe(true)
  expect(c.validCoop(broken.coop)).toBe(true)
})

test('filons : un par créneau de 4 h', () => {
  const s = allOpen(1e6)
  const dug = w.digVein(s, NOW)
  expect(dug.gained >= WORLDS.find((x) => x.id === 'desert').buildings[0].cost * VEIN.floor).toBe(true)
  expect(w.digVein(dug.coop, NOW + 1000)).toBe(null)
  expect(w.digVein(dug.coop, NOW + VEIN.every * 1000)).not.toBe(null)
})

test('automates : ils achètent dans les mondes une fois la poule-robot là', () => {
  let s = allOpen(1e9)
  expect(w.automataBuy(s).bought).toBe(0)
  s = { ...s, worlds: { ...s.worlds, city: { ...s.worlds.city, buildings: { gearbox: 10, robot: 1 } } } }
  const r = w.automataBuy(s)
  expect(r.bought > 0).toBe(true)
  expect(w.automataBuy(w.toggleAutomata(s)).bought).toBe(0)
})

test('constellations : étoiles de plus en plus chères, bonus complet à 5', () => {
  let s = allOpen(1e30)
  const first = w.starCost(s)
  s = w.buyStar(s, 'lyre')
  expect(w.starCost(s) > first).toBe(true)
  for (let i = 1; i < STARS_PER; i++) s = w.buyStar(s, 'lyre')
  expect(w.buyStar(s, 'lyre')).toBe(null)
  expect(Math.abs(w.starBonus(s, 'prod') - 0.3) < 1e-9).toBe(true)
  expect(c.globalMultiplier(s) > c.globalMultiplier({ ...s, worlds: { ...s.worlds, nebula: { ...s.worlds.nebula, stars: {} } } })).toBe(true)
  expect(c.validCoop(s)).toBe(true)
})

test('comptoirs : la monnaie du monde achète pour la ferme, prix qui double, limite du jour', () => {
  let s = allOpen(1e30)
  const offer = COUNTER.island[0]
  const p1 = w.offerPrice(s, 'island', offer, NOW)
  s = w.buyOffer(s, 'island', offer.id, NOW).coop
  expect(s.boosts['prod-2']).toBe(1)
  expect(w.offerPrice(s, 'island', offer, NOW)).toBe(p1 * 2)
  for (let i = 1; i < offer.max; i++) s = w.buyOffer(s, 'island', offer.id, NOW).coop
  expect(w.buyOffer(s, 'island', offer.id, NOW)).toBe(null)
  // a new day
  expect(w.buyOffer(s, 'island', offer.id, NOW + 86_400_000)).not.toBe(null)
  const relic = w.buyOffer(s, 'nebula', 'relic', NOW, [0, 0.5, 0.5])
  expect(relic.relic).not.toBe(null)
  expect(c.validCoop(relic.coop)).toBe(true)
})

test('paliers : récompenses une fois, monument pour la ferme au dernier', () => {
  let s = allOpen(1e24)
  expect(w.stepsReady(s)).toBe(WORLDS.length * WORLD_STEPS.length)
  for (let i = 0; i < WORLD_STEPS.length; i++) s = w.claimStep(s, 'island', i)
  expect(w.claimStep(s, 'island', 0)).toBe(null)
  expect(f.decosOwned(s, 'monument-island')).toBe(1)
  expect(s.tickets).toBe(3)
  expect(c.validCoop(s)).toBe(true)
})

test('décos des mondes : payées en monnaie du monde, les cadeaux ne comptent pas', () => {
  let s = allOpen(1e10)
  const before = s.worlds.island.amount
  s = f.buyDeco(s, 'palm', null, null, NOW)
  expect(s.worlds.island.amount < before).toBe(true)
  expect(f.buyDeco({ ...c.freshCoop(NOW), eggs: 1e20 }, 'palm', null, null, NOW)).toBe(null)
  expect(f.decoForSale('monument-island')).toBe(false)
  s = f.giveDeco(s, 'trophy-pole')
  expect(f.giveDeco(s, 'trophy-pole')).toBe(null)
  expect(f.decosTotal(s)).toBe(1)
})

test('boss des mondes : trophée au niveau 10, relique tous les 10 niveaux', () => {
  const s = { ...allOpen(1e10), bosses: { island: { level: 10, day: '2026-12-01', tries: 0 } } }
  const r = c.finishBoss(s, 'island', 1e9, NOW, [0.1, 0.1])
  expect(r.won).toBe(true)
  expect(r.trophy.id).toBe('trophy-island')
  expect(r.relic).not.toBe(null)
  expect(c.validCoop(r.coop)).toBe(true)
})

test('rêves : le temps d’absence rapporte jusqu’à ×3 au Pays des Songes', () => {
  const s = allOpen(1e6)
  const pps = w.worldPps(s, 'dream')
  const away = w.advanceWorlds(s, 8 * 3600).worlds.dream.amount - s.worlds.dream.amount
  expect(Math.abs(away / (pps * 8 * 3600) - 3) < 1e-9).toBe(true)
})

test('toucher : le gain se lit même avec un énorme stock d’œufs', () => {
  const s = { ...c.freshCoop(NOW), eggs: 6e20 }
  expect(c.tap(s, 1, NOW).eggs - s.eggs).toBe(0)
  expect(c.tapEarned(s, 1, NOW) > 0).toBe(true)
})

test('le Pays des Songes est le monde le plus dur : portail à 10 Qn, bâtiments plus chers et qui montent plus vite', () => {
  const byId = (id) => WORLDS.find((world) => world.id === id)
  const dream = byId('dream')
  const nebula = byId('nebula')
  expect(dream.portal).toBe(1e25)
  expect(dream.growth).toBe(1.35)
  expect(w.worldCost(dream, dream.buildings[0], 50) / w.worldCost(nebula, nebula.buildings[0], 50)).toBeGreaterThan(1e3)
  let s = { ...c.freshCoop(NOW), eggs: 1e20 }
  for (const world of WORLDS.slice(0, -1)) s = w.openPortal(s, world.id)
  expect(w.isOpen(s, 'nebula')).toBe(true)
  expect(w.openPortal(s, 'dream')).toBe(null)
  expect(w.isOpen(w.openPortal({ ...s, eggs: 1e25 }, 'dream'), 'dream')).toBe(true)
})

test('remise à zéro : le Pays des Songes se referme une fois sur les anciennes sauvegardes', () => {
  const base = allOpen(1e12)
  const old = { ...base, world: 'dream', wsteps: ['dream:0', 'island:0'], bosses: { dream: { level: 2, day: '2026-12-15', tries: 0 } } }
  delete old.resets
  const up = c.upgradeCoop(old)
  expect(up.worlds.dream).toBe(undefined)
  expect(Boolean(up.worlds.nebula)).toBe(true)
  expect(up.world).toBe('farm')
  expect(up.wsteps).toEqual(['island:0'])
  expect(up.bosses.dream).toBe(undefined)
  expect(up.resets).toBe(1)
  expect(c.validCoop(up)).toBe(true)
  // reopened under the new rules: it stays open
  const again = w.openPortal({ ...up, eggs: 1e25 }, 'dream')
  expect(Boolean(c.upgradeCoop(again).worlds.dream)).toBe(true)
  // a new farm needs no reset
  expect(c.freshCoop(NOW).resets).toBe(1)
})

test('Pays des Songes : chaque bâtiment demande 25 du précédent, et les automates n’y achètent rien', () => {
  let s = allOpen(1e12)
  const dream = WORLDS.find((world) => world.id === 'dream')
  const [first, second] = dream.buildings
  s = { ...s, worlds: { ...s.worlds, dream: { ...s.worlds.dream, amount: 1e300, lifetime: 1e300, buildings: {} } } }
  expect(w.worldBuildingLock(s, 'dream', first.id)).toBe(null)
  expect(w.worldBuildingLock(s, 'dream', second.id).need).toBe(25)
  expect(w.buyWorldBuildings(s, 'dream', second.id, 1)).toBe(s)
  s = w.buyWorldBuildings(s, 'dream', first.id, 25)
  expect(w.worldBuildingLock(s, 'dream', second.id)).toBe(null)
  expect(w.worldOwned(w.buyWorldBuildings(s, 'dream', second.id, 1), 'dream', second.id)).toBe(1)
  // other worlds have no chain
  expect(w.worldBuildingLock(s, 'island', WORLDS[0].buildings[2].id)).toBe(null)
  // the automata leave the dream alone
  const auto = { ...s, worlds: { ...s.worlds, city: { ...s.worlds.city, buildings: { ...s.worlds.city.buildings, robot: 1 }, auto: true } } }
  if (w.automataOn(auto)) expect(w.automataBuy(auto).coop.worlds.dream).toEqual(auto.worlds.dream)
})

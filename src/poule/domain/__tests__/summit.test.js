import { expect, it as test } from 'vitest'
import { GEAR_BAG, RARITIES, SUMMIT_UNLOCK, TOWER_SECONDS, TOWER_TAPS_PER_SECOND, TOWER_TRIES, VERTUS } from '../../config/summit.js'
import { WORLDS } from '../../config/worlds.js'
import * as c from '../coop.js'
import * as S from '../summit.js'
import * as w from '../worlds.js'

const NOW = Date.UTC(2026, 11, 15, 12)
const DAY = 86_400_000

/** A late farm: every world open, 1 Qd laid. */
function lateFarm(lifetime = SUMMIT_UNLOCK) {
  let s = { ...c.freshCoop(NOW), eggs: 1e26, buildings: { perch: 10 }, feathers: 0 }
  for (const world of WORLDS) s = w.openPortal(s, world.id)
  return { ...s, eggs: 0, lifetime, total: 1e20 }
}

test('Sommet : fermé avant 1 Qd, ouvert après', () => {
  expect(S.summitOpen(c.freshCoop(NOW))).toBe(false)
  expect(S.summitOpen(lateFarm())).toBe(true)
  expect(S.essenceFor(SUMMIT_UNLOCK)).toBe(10)
  expect(S.essenceFor(SUMMIT_UNLOCK * 1000)).toBe(100)
  expect(S.essenceFor(SUMMIT_UNLOCK / 2)).toBe(0)
})

test('Transcendance : ferme et mondes repartent, l’Essence reste et booste', () => {
  const before = { ...lateFarm(SUMMIT_UNLOCK * 8), expeditions: [] }
  expect(c.validCoop(before)).toBe(true)
  const { coop: after, gained } = c.transcend(before)
  expect(gained).toBe(20)
  expect(Object.keys(after.worlds)).toEqual([])
  expect(after.eggs).toBe(0)
  expect(after.summit.essence).toBe(20)
  expect(after.summit.ascends).toBe(1)
  expect(after.lifetime).toBe(before.lifetime)
  expect(after.moves).toBe(before.moves + 1)
  expect(c.validCoop(after)).toBe(true)
  // ×(1 + 0,5 × 20) = ×11 of production, everything else equal
  const farm = { ...after, buildings: { perch: 10 } }
  expect(Math.abs(c.production(farm) / c.production({ ...farm, summit: null }) - 11) < 1e-6).toBe(true)
  // nothing more to gain until the lifetime grows
  expect(c.transcend(after)).toBe(null)
  expect(c.transcend({ ...c.freshCoop(NOW), lifetime: 1e20 })).toBe(null)
})

test('Transcendance : les poules en expédition dans un monde reviennent à la ferme', () => {
  const farm = lateFarm(SUMMIT_UNLOCK)
  const hen = 'fermiere'
  const away = { ...farm, hens: { [hen]: 1 }, expeditions: [{ hen, place: 'island', kind: 'short', start: NOW, end: NOW + 1000, amount: 5, tickets: 0, fragments: 0 }] }
  expect(c.validCoop(away)).toBe(true)
  const { coop } = c.transcend(away)
  expect(coop.expeditions[0].place).toBe('farm')
  expect(c.validCoop(coop)).toBe(true)
})

test('Vertus : achetées en Essence, prix qui monte, bonus au labo commun', () => {
  let s = { ...lateFarm(), summit: { ...S.freshSummit(), essence: 10 } }
  expect(S.vertuCost(s, 'abundance')).toBe(1)
  s = S.buyVertu(s, 'abundance')
  expect(S.vertuCost(s, 'abundance')).toBe(2)
  s = S.buyVertu(s, 'abundance')
  expect(S.freeEssence(s)).toBe(7)
  expect(c.lasting(s, 'prod') >= 1).toBe(true)
  expect(S.buyVertu({ ...s, summit: { ...s.summit, essence: 3 } }, 'gates')).toBe(null)
  expect(c.validCoop(s)).toBe(true)
  for (const v of VERTUS) expect(v.max > 0 && v.cost > 0).toBe(true)
})

test('Passe-mondes : portails moins chers, jusqu’à moitié prix', () => {
  const base = { ...c.freshCoop(NOW), summit: { ...S.freshSummit(), vertus: { gates: 5 } } }
  expect(w.portalCost(base, 'island')).toBe(WORLDS[0].portal * 0.5)
  expect(w.portalCost(c.freshCoop(NOW), 'island')).toBe(WORLDS[0].portal)
})

test('Tour : on grimpe tous les étages battus, 3 essais par jour, retour à l’étage 1 chaque semaine', () => {
  let s = { ...lateFarm(), summit: S.freshSummit() }
  expect(S.towerToday(s, NOW)).toEqual({ floor: 1, hp: 150, left: TOWER_TRIES, top: 0, best: 0 })
  // too weak
  let r = c.finishTowerFight(s, 100, NOW, [0.5])
  expect(r.won).toBe(false)
  s = r.coop
  // enough for floors 1 to 5 (150 × 1,13^4 ≈ 244)
  r = c.finishTowerFight(s, 250, NOW, [0, 0.99, 0.5, 0.5])
  expect(r.won).toBe(true)
  expect(r.from).toBe(1)
  expect(r.to).toBe(6)
  expect(r.shards).toBe(1 + 1 + 2 + 2 + 3)
  expect(r.items.length).toBe(1)
  s = r.coop
  expect(s.summit.tower.best).toBe(5)
  expect(c.validCoop(s)).toBe(true)
  s = c.finishTowerFight(s, 0, NOW).coop
  expect(c.finishTowerFight(s, 1e9, NOW)).toBe(null)
  // next day: tries back, same floor; next week: floor 1, best kept
  expect(S.towerToday(s, NOW + DAY).left).toBe(TOWER_TRIES)
  expect(S.towerToday(s, NOW + DAY).floor).toBe(6)
  expect(S.towerToday(s, NOW + 7 * DAY).floor).toBe(1)
  expect(S.towerToday(s, NOW + 7 * DAY).best).toBe(5)
  // the best floor adds production for good
  expect(Math.abs(S.summitEffect(s, 'prod') - 0.05) < 1e-9).toBe(true)
})

test('Tour : les dégâts d’un combat sont plafonnés à ce qu’une personne peut taper', () => {
  const s = { ...lateFarm(), summit: S.freshSummit() }
  const cap = TOWER_SECONDS * TOWER_TAPS_PER_SECOND * c.towerDamage(s)
  const r = c.finishTowerFight(s, 1e30, NOW)
  expect(r.to - 1).toBe(S.floorReached(1, cap))
})

test('Équipement : porter, améliorer, fusionner, recycler', () => {
  let summit = { ...S.freshSummit(), shards: 1000 }
  for (let i = 0; i < 4; i++) {
    const item = S.makeItem(summit, 'feet', 0, [0, 0])
    summit = { ...summit, bag: [...summit.bag, item], next: summit.next + 1 }
  }
  let s = { ...lateFarm(), summit }
  const before = c.towerDamage(s)
  s = S.wearItem(s, 1)
  expect(c.towerDamage(s) > before).toBe(true)
  expect(Math.abs(S.gearEffect(s, 'atk') - 0.2) < 1e-9).toBe(true)
  s = S.upgradeItem(s, 1)
  expect(s.summit.bag[0].l).toBe(1)
  expect(s.summit.shards).toBe(995)
  expect(Math.abs(S.gearEffect(s, 'atk') - 0.24) < 1e-9).toBe(true)
  // a worn item can neither be fused nor salvaged
  expect(S.fuseItems(s, [1, 2, 3])).toBe(null)
  expect(S.salvageItem(s, 1)).toBe(null)
  const fused = S.fuseItems(s, [2, 3, 4], [0, 0])
  expect(fused.item.r).toBe(1)
  expect(fused.item.s).toBe('feet')
  s = fused.coop
  expect(s.summit.bag.length).toBe(2)
  const shards = s.summit.shards
  s = S.salvageItem(s, fused.item.id)
  expect(s.summit.shards).toBe(shards + 8)
  expect(c.validCoop(s)).toBe(true)
  expect(c.validCoop({ ...s, summit: { ...s.summit, worn: { head: 1 } } })).toBe(false)
})

test('Équipement : rareté selon l’étage, sac plafonné', () => {
  expect(S.rollRarity(1, 0, 0.999)).toBe(0)
  expect(S.rollRarity(1, 0, 0.0001)).toBe(4)
  expect(S.rollRarity(200, 0, 0.5) >= S.rollRarity(1, 0, 0.5)).toBe(true)
  const item = { id: 1, s: 'body', r: 4, m: 0, x: 1, l: RARITIES[4].max }
  expect(S.upgradeCost(item)).toBe(null)
  expect(S.itemStats(item).length).toBe(2)
  expect(GEAR_BAG).toBe(40)
})

test('Classement de la Tour : la ligne de la semaine', () => {
  let s = { ...lateFarm(), summit: S.freshSummit() }
  expect(S.towerEntry(s, 'Théo', NOW)).toBe(null)
  s = c.finishTowerFight(s, 250, NOW, [0.9, 0.9, 0.5, 0.5]).coop
  expect(S.towerEntry(s, 'Théo', NOW)).toEqual({ week: S.weekOf(NOW), pseudo: 'Théo', floor: 5 })
  expect(S.towerEntry(s, 'Théo', NOW + 7 * DAY)).toBe(null)
})

test('Équipement : jamais deux fois le même bonus sur un objet', () => {
  const summit = S.freshSummit()
  for (const slot of ['head', 'body', 'feet', 'charm'])
    for (let a = 0; a < 1; a += 0.1)
      for (let b = 0; b < 1; b += 0.1) {
        const stats = S.itemStats(S.makeItem(summit, slot, 3, [a, b]))
        expect(new Set(stats.map((x) => x.key)).size).toBe(stats.length)
      }
})

test('Transcendance et déménagement restent valides au-delà d’un milliard de plumes', () => {
  // Like Tecool on 21 Dec 2026: 9,7 × 10³⁵ eggs laid, 371 M feathers, a move would bring 2,1 G.
  const farm = { ...lateFarm(9.7e35), feathers: 371_055_324, featherSpent: 3756 }
  expect(c.validCoop(farm)).toBe(true)
  const { coop } = c.transcend(farm)
  expect(coop.feathers > 1e9).toBe(true)
  expect(c.validCoop(coop)).toBe(true)
  const moved = c.moveHouse(farm)
  expect(c.validCoop(moved.coop ?? moved)).toBe(true)
})

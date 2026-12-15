import { expect, it as test } from 'vitest'
import { MARKET_DAILY_CAP } from '../config/coop.js'
import * as c from './coop.js'

const NOW = Date.UTC(2026, 10, 26, 12)

test('une partie neuve est valide', () => expect(c.validCoop(c.freshCoop(NOW))).toBe(true))

test('toucher pond des œufs, les bâtiments coûtent de plus en plus', () => {
  let s = c.tap(c.freshCoop(NOW), 15, NOW)
  expect(s.eggs).toBe(15)
  s = c.buyBuilding(s, 'nest')
  expect(s.eggs).toBe(0)
  expect(c.buildingCost('nest', 1) > c.buildingCost('nest', 0)).toBeTruthy()
})

test('les poules équipées sont limitées à 3 et doivent être possédées', () => {
  let s = { ...c.freshCoop(NOW), hens: { cocotte: 1, grisette: 1, rousse: 1, fermiere: 1 } }
  for (const id of Object.keys(s.hens)) s = c.equipHen(s, id)
  expect(s.equipped.length).toBe(3)
  expect(c.validCoop(s)).toBe(true)
  expect(c.equipHen(c.freshCoop(NOW), 'cocotte').equipped.length).toBe(0)
})

test('le marché plafonne à 800 jetons par jour, quelle que soit la fortune', () => {
  const s = { ...c.freshCoop(NOW), eggs: 1e18, buildings: { rocket: 500 } }
  const a = c.sellEggs(s, NOW)
  expect(a.cents).toBe(MARKET_DAILY_CAP)
  expect(c.sellEggs(a.coop, NOW).cents).toBe(0)
  expect(c.sellEggs(a.coop, NOW + 86400000).cents).toBe(MARKET_DAILY_CAP)
})

test('les poules ne touchent pas au plafond du marché', () => {
  const s = { ...c.freshCoop(NOW), eggs: 1e18, hens: { marchande: 5 }, equipped: ['marchande'] }
  expect(c.sellEggs(s, NOW).cents).toBe(MARKET_DAILY_CAP)
})

test('hors ligne : plafonné à 12 h', () => {
  const s = { ...c.freshCoop(NOW), buildings: { perch: 10 } }
  expect(c.offlineGain(s, 99 * 3600)).toBe(c.offlineGain(s, 12 * 3600))
})

test('la frénésie multiplie par 3 pendant sa durée', () => {
  const s = { ...c.freshCoop(NOW), buildings: { perch: 1 }, frenzyUntil: NOW }
  expect(c.tick(s, 10, NOW).eggs).toBe(30)
})

test('tirage de poule et doublon', () => {
  const hen = c.drawHen(0.99, 0)
  expect(hen.rarity).toBe('legendary')
  const once = c.receiveHen(c.freshCoop(NOW), hen)
  expect(once.fresh).toBe(true)
  const twice = c.receiveHen(once.coop, hen)
  expect(twice.fresh).toBe(false)
  expect(twice.coop.hens[hen.id]).toBe(2)
})

test('le niveau d’une poule augmente son bonus', () => {
  const base = { ...c.freshCoop(NOW), buildings: { perch: 10 }, equipped: ['grisette'] }
  const p1 = c.production({ ...base, hens: { grisette: 1 } })
  const p5 = c.production({ ...base, hens: { grisette: 5 } })
  expect(p5 > p1).toBeTruthy()
})

test('début simple : tout est caché au départ', () => {
  const s = c.freshCoop(NOW)
  for (const part of ['upgrades', 'golden', 'hens', 'market', 'skins', 'prestige']) expect(c.unlocked(s, part)).toBe(false)
  const { shown, next } = c.visibleBuildings(s)
  expect(shown.length).toBe(0)
  expect(next.id).toBe('nest')
})

test('les bâtiments se révèlent et les trophées tombent', () => {
  const s = c.refresh({ ...c.tap(c.freshCoop(NOW), 1000, NOW) })
  expect(s.coop.revealed.includes('nest')).toBeTruthy()
  expect(s.trophies.some((t) => t.id === 'taps-1000')).toBeTruthy()
  expect(c.production({ ...s.coop, buildings: { nest: 1 } }) > c.production({ ...s.coop, trophies: [], buildings: { nest: 1 } })).toBeTruthy()
})

test('paliers : 50 bâtiments doublent leur production', () => {
  const s = c.freshCoop(NOW)
  expect(c.buildingPps({ ...s, buildings: { shed: 50 } }, 'shed')).toBe(2200)
})

test('effet de masse : les petits bâtiments rapportent plus au-delà de 25', () => {
  const s = c.freshCoop(NOW)
  expect(c.massBonus({ ...s, buildings: { perch: 25 } }, 'perch')).toBe(0)
  expect(c.buildingPps({ ...s, buildings: { perch: 50 } }, 'perch')).toBeGreaterThan(124.9)
  expect(c.buildingPps({ ...s, buildings: { perch: 50 } }, 'perch')).toBeLessThan(125.1)
  expect(c.massBonus({ ...s, buildings: { nest: 125 } }, 'nest')).toBe(2)
  expect(c.massBonus({ ...s, buildings: { shed: 300 } }, 'shed')).toBe(0)
})

test('mes bonus : un résumé lisible', () => {
  const s = { ...c.freshCoop(NOW), buildings: { nest: 60, shed: 2 }, trophies: ['first-egg'], feathers: 3, hens: { grisette: 1 }, equipped: ['grisette'] }
  const all = c.bonusSummary(s, NOW)
  expect(all.total.startsWith('×')).toBe(true)
  expect(all.production.map((l) => l.label)).toEqual(['🐔 Poules au perchoir', '🏆 Trophées', '🪶 Plumes d’or'])
  expect(all.buildings[0].detail).toBe('paliers ×2 · masse +70 %')
  expect(all.buildings[1].detail).toBe('aucun bonus')
})

test('déménager donne des plumes, garde les poules et remet à zéro', () => {
  const rich = { ...c.freshCoop(NOW), eggs: 5, lifetime: 8e9, total: 8e9, buildings: { rocket: 3 }, hens: { cocotte: 2 } }
  const { coop, gained } = c.moveHouse(rich)
  expect(gained).toBe(2)
  expect(coop.eggs).toBe(0)
  expect(coop.buildings).toEqual({})
  expect(coop.hens.cocotte).toBe(2)
  expect(c.validCoop(coop)).toBe(true)
  expect(c.moveHouse(coop)).toBe(null)
  const perked = c.buyPerk(coop, 'nest-memory')
  expect(c.freeFeathers(perked)).toBe(1)
  expect(perked.buildings.nest).toBe(10)
  expect(c.validCoop(perked)).toBe(true)
})

test('éclosion : coûte des œufs, refus sinon', () => {
  expect(c.hatch(c.freshCoop(NOW), 0.5, 0.5)).toBe(null)
  expect(c.hatch({ ...c.freshCoop(NOW), eggs: 5000 }, 0.5, 0.5).hen).toBeTruthy()
})

test('équilibre : le ticket quotidien reste borné même avec tout acheté', () => {
  let s = { ...c.freshCoop(NOW), eggs: 1e30 }
  expect(c.sellEggs(s, NOW).cents <= MARKET_DAILY_CAP).toBe(true)
})

test('achat ×10 et max : prix cumulé, compteur d’achats', () => {
  const s = { ...c.freshCoop(NOW), eggs: 1e6 }
  const ten = c.buyBuildings(s, 'nest', 10)
  expect(ten.buildings.nest).toBe(10)
  expect(ten.bought).toBe(10)
  expect(Math.round(s.eggs - ten.eggs)).toBe(c.buildingCostN('nest', 0, 10))
  const max = c.buyBuildings(s, 'nest', 'max')
  expect(max.eggs >= 0).toBe(true)
  expect(max.eggs < c.buildingCost('nest', max.buildings.nest)).toBe(true)
  expect(c.buyBuildings({ ...s, eggs: 10 }, 'nest', 10)).toEqual({ ...s, eggs: 10 })
})

test('commandes du jour : progression, livraison, ticket à la troisième', () => {
  let s = c.rollDay({ ...c.freshCoop(NOW), lifetime: 5000 }, NOW)
  expect(s.orders.list.length).toBe(3)
  expect(c.rollDay(s, NOW).orders).toBe(s.orders)
  expect(c.claimOrder(s, 0, NOW)).toBe(null)
  s = { ...s, lifetime: 1e12, taps: 1e6, golden: 99, hatched: 99, bought: 999 }
  for (const i of [0, 1, 2]) s = c.claimOrder(s, i, NOW).coop
  expect(s.tickets).toBe(1)
  expect(c.claimOrder(s, 0, NOW)).toBe(null)
  expect(c.validCoop(s)).toBe(true)
})

test('calendrier : série, remise à zéro après un jour manqué, tickets au jour 3', () => {
  let s = c.freshCoop(NOW)
  for (let d = 0; d < 3; d++) s = c.claimCalendar(s, NOW + d * 86400000).coop
  expect(s.calendar.streak).toBe(3)
  expect(s.tickets).toBe(1)
  expect(c.claimCalendar(s, NOW + 2 * 86400000)).toBe(null)
  expect(c.calendarToday(s, NOW + 5 * 86400000).streak).toBe(1)
})

test('collections : bonus quand toute une rareté est réunie', async () => {
  const { SPECIAL_HENS } = await import('../config/coop.js')
  const s = { ...c.freshCoop(NOW), buildings: { perch: 10 } }
  const commons = SPECIAL_HENS.filter((h) => h.rarity === 'common' && !h.event)
  expect(c.production({ ...s, hens: Object.fromEntries(commons.slice(1).map((h) => [h.id, 1])) })).toBe(c.production(s))
  const all = { ...s, hens: Object.fromEntries(commons.map((h) => [h.id, 1])) }
  expect(Math.abs(c.production(all) / c.production(s) - 1.03) < 1e-9).toBe(true)
})

test('objectif de famille : paliers une fois par semaine', () => {
  let s = c.rollDay({ ...c.freshCoop(NOW), lifetime: 10 }, NOW)
  s = { ...s, lifetime: 20 }
  const r = c.claimFamily(s, 0, 2e6)
  expect(r.tickets).toBe(1)
  expect(c.claimFamily(r.coop, 0, 2e6)).toBe(null)
  expect(c.claimFamily(r.coop, 1, 2e6)).toBe(null)
  expect(c.rollDay(r.coop, NOW + 8 * 86400000).family.claimed).toEqual([])
})

test('événement : poule et décor seulement pendant Noël', () => {
  const dec = Date.UTC(2026, 11, 10)
  const s = { ...c.freshCoop(NOW), eggs: 1e6 }
  expect(c.buySkin(s, 'snow', NOW).skins.includes('snow')).toBe(false)
  expect(c.buySkin(s, 'snow', dec).skins.includes('snow')).toBe(true)
  expect(c.drawHen(0.95, 0.99).id === 'neige').toBe(false)
  expect(c.caughtGolden(s, dec, 0.99, 0.5, 0.1).hen.id).toBe('neige')
})

test('une ancienne sauvegarde du poulailler est mise à niveau', () => {
  const old = { ...c.freshCoop(NOW) }
  for (const key of ['hatched', 'bought', 'bestPps', 'played', 'tickets', 'orders', 'calendar', 'week', 'family']) delete old[key]
  expect(c.validCoop(old)).toBe(false)
  expect(c.validCoop(c.upgradeCoop(old))).toBe(true)
})

test('mondes : portail, monnaie, usine, bonus pour la ferme, hors ligne', async () => {
  const w = await import('./worlds.js')
  let s = { ...c.freshCoop(NOW), eggs: 1e9, grain: 300, buildings: { perch: 10 } }
  expect(w.openPortal(s, 'pole')).toBe(null)
  s = w.openPortal(s, 'island')
  expect(s.eggs).toBe(5e8)
  expect(c.validCoop(s)).toBe(true)
  s = w.tapWorld(s, 'island', 10)
  s = w.buyWorldBuildings(s, 'island', 'shell-beach', 1)
  expect(w.worldPps(s, 'island') > 0).toBe(true)
  const before = w.worldPps(s, 'island')
  s = { ...s, worlds: { island: { ...s.worlds.island, amount: 1e9, lifetime: 1e9, buildings: { ...s.worlds.island.buildings, 'shell-factory': 4 } } } }
  expect(Math.abs(w.worldPps(s, 'island') / before - 1.2) < 1e-9).toBe(true)
  const t = c.tick(s, 10, NOW)
  expect(t.worlds.island.amount > s.worlds.island.amount).toBe(true)
  const big = { ...s, worlds: { island: { ...s.worlds.island, lifetime: 2e9 } } }
  expect(c.production(big) > c.production({ ...s, worlds: {} })).toBe(true)
  expect(c.validCoop({ ...s, world: 'island' })).toBe(true)
  expect(c.validCoop({ ...s, world: 'pole' })).toBe(false)
})

test('une vraie session reste toujours sauvegardable (ticks fractionnaires, achats, déménagement)', async () => {
  const w = await import('./worlds.js')
  let s = c.rollDay(c.freshCoop(NOW), NOW)
  let now = NOW
  for (let step = 0; step < 4000; step++) {
    now += 250
    s = c.tick(s, 0.25 + (step % 7) * 0.013, now)
    s = c.tap(s, 1 + (step % 3), now, [0.5])
    if (step % 10 === 0) for (const id of ['nest', 'straw', 'perch', 'waterer']) s = c.buyBuildings(s, id, 'max')
    if (step === 2000) s = { ...s, grain: 300, eggs: s.eggs + 2e9, lifetime: s.lifetime + 9e9, total: s.total + 9e9 }
    if (step === 2001) s = w.openPortal(s, 'island') ?? s
    if (step === 2500) s = c.moveHouse(s).coop
    s = c.refresh(c.rollDay(s, now)).coop
    expect(c.validCoop(s)).toBe(true)
  }
  expect(s.moves).toBe(1)
})

test('déménagement : les poules s’installent, leurs bonus reviennent peu à peu', () => {
  const base = { ...c.freshCoop(NOW), buildings: { perch: 10 }, hens: { fermiere: 5 }, equipped: ['fermiere'] }
  const full = c.production(base)
  const moved = c.moveHouse({ ...base, lifetime: 8e9, total: 8e9 }).coop
  expect(c.settling(moved)).toBe(0)
  const plain = c.production({ ...moved, buildings: { perch: 10 }, equipped: [] })
  expect(c.production({ ...moved, buildings: { perch: 10 } })).toBe(plain)
  expect(c.settling({ ...moved, total: 4e8 })).toBe(0.5)
  expect(c.settling({ ...moved, total: 8e8 })).toBe(1)
  expect(full > 0).toBe(true)
})

test('nouvelles poules : effets et équilibre', async () => {
  const w = await import('./worlds.js')
  const { SPECIAL_HENS } = await import('../config/coop.js')
  expect(SPECIAL_HENS.filter((h) => !h.event && !h.night).length).toBe(32)
  const base = { ...c.freshCoop(NOW), buildings: { perch: 10 }, eggs: 1e9, grain: 1e6 }
  const eq = (ids, levels = 1) => ({ ...base, hens: Object.fromEntries(ids.map((id) => [id, levels])), equipped: ids })
  expect(c.orderReward(eq(['bavarde'])) / c.orderReward(base)).toBe(1.25)
  expect(c.hatchCost(eq(['mere'])) < c.hatchCost({ ...eq(['mere']), equipped: [] })).toBe(true)
  const pack = c.production(eq(['meneuse', 'cocotte', 'rousse']))
  expect(Math.abs(pack / c.production(base) - 1.09) < 1e-9).toBe(true)
  // the incubator gets dearer as the collection grows
  const all = { ...base, hens: Object.fromEntries(SPECIAL_HENS.filter((h) => !h.event && !h.night).map((h) => [h.id, 5])) }
  expect(c.hatchCost(all) / c.hatchCost(base) > 15).toBe(true)
  // a full collection at max level stays reasonable: best 3 production hens + collections well under ×4
  const best = { ...all, equipped: ['doree', 'savante', 'meneuse'] }
  expect(c.production(best) / c.production(base) < 4).toBe(true)
  // world hens
  let s = w.openPortal(eq(['plongeuse']), 'island')
  s = { ...s, worlds: { island: { ...s.worlds.island, buildings: { 'shell-beach': 10 } } } }
  expect(Math.abs(w.worldPps(s, 'island') / w.worldPps({ ...s, equipped: [] }, 'island') - 1.25) < 1e-9).toBe(true)
  // the Déménageuse halves the settling
  const moved = { ...c.moveHouse({ ...eq(['demenageuse']), lifetime: 8e9, total: 8e9 }).coop, total: 4e8 }
  expect(c.settling(moved)).toBe(1)
})

test('mondes : départ assuré, touchers à l’échelle de la production', async () => {
  const w = await import('./worlds.js')
  const { WORLDS } = await import('../config/worlds.js')
  let s = { ...c.freshCoop(NOW), eggs: 1e26, grain: 1e6 }
  for (const world of WORLDS) s = w.openPortal(s, world.id)
  for (const world of WORLDS) {
    const first = world.buildings[0]
    expect(s.worlds[world.id].amount >= first.cost * 4).toBe(true)
    const tap = w.worldTapValue({ ...s, worlds: { ...s.worlds, [world.id]: { ...s.worlds[world.id], buildings: {} } } }, world.id)
    // a tap is worth 10 s of the first building, like on the farm: taps never beat the buildings by far
    expect(Math.abs(tap / first.pps - 10) < 1e-9).toBe(true)
  }
})

test('mangeoire : le grain double la production, plafonné à 4 h', async () => {
  const w = await import('./worlds.js')
  let s = { ...c.freshCoop(NOW), buildings: { perch: 10 }, grain: 1000 }
  expect(c.feed({ ...s, grain: 10 }, NOW)).toBe(null)
  const fed = c.feed(s, NOW)
  expect(fed.grain).toBe(950)
  expect(fed.fedUntil).toBe(NOW + 15 * 60_000)
  expect(c.tick(fed, 10, NOW + 10_000).eggs).toBe(c.tick(s, 10, NOW + 10_000).eggs * 2)
  let max = s
  for (let i = 0; i < 30; i++) max = c.feed(max, NOW) ?? max
  expect(max.fedUntil).toBe(NOW + 4 * 3_600_000)
  expect(c.validCoop(max)).toBe(true)
  // portals cost eggs only: the grain stays for the feeder
  const rich = { ...c.freshCoop(NOW), eggs: 1e9, grain: 40 }
  expect(w.openPortal({ ...rich, eggs: 1e3 }, 'island')).toBe(null)
  const opened = w.openPortal(rich, 'island')
  expect(opened.grain).toBe(40)
  expect(opened.eggs).toBe(1e9 - 5e8)
})

test('expéditions : la poule part, son bonus s’arrête, elle revient avec son butin', () => {
  let s = { ...c.freshCoop(NOW), buildings: { perch: 10 }, hens: { fermiere: 3, cocotte: 1 }, equipped: ['fermiere'] }
  const before = c.production(s)
  s = c.sendExpedition(s, 'fermiere', 'farm', 'long', NOW)
  expect(s.equipped).toEqual([])
  expect(c.production(s) < before).toBe(true)
  expect(c.equipHen(s, 'fermiere').equipped).toEqual([])
  expect(c.validCoop(s)).toBe(true)
  expect(c.claimExpedition(s, 'fermiere', NOW + 3600_000)).toBe(null)
  const back = c.claimExpedition(s, 'fermiere', NOW + 8 * 3600_000)
  expect(back.coop.tickets).toBe(2)
  expect(back.coop.fragments).toBe(1)
  expect(back.coop.eggs > 0).toBe(true)
  expect(c.validCoop(back.coop)).toBe(true)
  const frag = c.hatchFragments({ ...back.coop, fragments: 5 }, 0.1, 0.5)
  expect(frag.hen.rarity).toBe('legendary')
  expect(frag.coop.fragments).toBe(0)
})

test('boss : 3 essais par jour, battu il paie et monte de niveau', () => {
  let s = { ...c.freshCoop(NOW), buildings: { perch: 10 } }
  const hp = c.bossToday(s, 'farm', NOW).hp
  const lost = c.finishBoss(s, 'farm', hp / 2, NOW)
  expect(lost.won).toBe(false)
  const won = c.finishBoss(lost.coop, 'farm', hp, NOW)
  expect(won.won).toBe(true)
  expect(won.coop.eggs > 0).toBe(true)
  expect(c.bossToday(won.coop, 'farm', NOW).level).toBe(2)
  const third = c.finishBoss(won.coop, 'farm', 1, NOW).coop
  expect(c.finishBoss(third, 'farm', 1e9, NOW)).toBe(null)
  expect(c.bossToday(third, 'farm', NOW + 86_400_000).left).toBe(3)
  expect(c.finishBoss(s, 'farm', 1e12, NOW).coop.bosses.farm.level).toBe(2)
  expect(c.validCoop(third)).toBe(true)
  expect(c.finishBoss(s, 'island', 1e9, NOW)).toBe(null)
})

test('fusion : 3 doublons au niveau max donnent une poule étoilée', () => {
  let s = { ...c.freshCoop(NOW), hens: { cocotte: 5 } }
  const hen = { id: 'cocotte' }
  for (let i = 0; i < 3; i++) s = c.receiveHen(s, hen).coop
  expect(s.dupes.cocotte).toBe(3)
  const star = c.fuseHen(s, 'cocotte')
  expect(star.hens.cocotte).toBe(6)
  expect(c.levelScale(6)).toBe(2.5)
  expect(c.validCoop(star)).toBe(true)
  expect(c.fuseHen(star, 'cocotte')).toBe(null)
})

test('nuit : poules de nuit seulement la nuit, hors du tirage normal', () => {
  const s = { ...c.freshCoop(NOW), eggs: 1e9 }
  for (let r = 0; r < 1; r += 0.05) expect(c.drawHen(r, r).night).toBe(undefined)
  expect(c.hatch(s, 0.5, 0.5, { night: true, rollNight: 0.01 }).hen.night).toBe(true)
  expect(c.hatch(s, 0.5, 0.5, { night: false, rollNight: 0.01 }).hen.night).toBe(undefined)
})

test('échanges : la poule offerte est mise de côté, puis revient ou est échangée', () => {
  const a0 = { ...c.freshCoop(NOW), hens: { cocotte: 1, rousse: 2 }, equipped: ['cocotte'] }
  const b0 = { ...c.freshCoop(NOW), hens: { disco: 1 } }
  const a1 = c.offerTrade(a0, 't1', 'cocotte')
  expect(a1.hens.cocotte).toBe(undefined)
  expect(a1.equipped).toEqual([])
  expect(c.validCoop(a1)).toBe(true)
  const trade = { id: 't1', give: 'cocotte', want: 'disco', status: 'open' }
  expect(c.acceptTrade({ ...b0, hens: {} }, trade)).toBe(null)
  const b1 = c.acceptTrade(b0, trade)
  expect(b1.hens).toEqual({ cocotte: 1 })
  const a2 = c.settleTrade(a1, { ...trade, status: 'accepted' })
  expect(a2.hens.disco).toBe(1)
  expect(c.settleTrade(a2, { ...trade, status: 'accepted' })).toBe(null)
  const back = c.settleTrade(c.offerTrade(a0, 't2', 'rousse'), { id: 't2', give: 'rousse', want: null, status: 'declined' })
  expect(back.hens.rousse).toBe(2)
  expect(c.validCoop(back)).toBe(true)
})

test('saison et course des familles', () => {
  const dec5 = Date.UTC(2026, 11, 5, 12)
  const ev = c.familyEventOf(dec5)
  expect(ev.active).toBe(true)
  expect(new Date(ev.from).getUTCDay()).toBe(6)
  let s = c.rollDay({ ...c.freshCoop(dec5), lifetime: 100 }, dec5)
  expect(s.event.id).toBe('2026-12')
  s = { ...s, lifetime: 600 }
  expect(c.eventEggs(s, '2026-12')).toBe(500)
  const r = c.claimFamilyEvent(s, '2026-12', { rank: 1, total: 2e15 })
  expect(r.tickets).toBe(15)
  expect(r.fragments).toBe(1)
  expect(c.claimFamilyEvent(r.coop, '2026-12', { rank: 1, total: 2e15 })).toBe(null)
  expect(c.monthEggs(s, dec5)).toBe(500)
  const won = c.claimSeason(s, '2026-11', 3)
  expect(won.skins.includes('golden-farm')).toBe(true)
  expect(c.claimSeason(won, '2026-11', 3)).toBe(null)
  expect(c.claimSeason(s, '2026-11', 11)).toBe(null)
  expect(c.validCoop(won)).toBe(true)
  expect(c.buySkin({ ...s, eggs: 1e20 }, 'golden-farm')).toEqual({ ...s, eggs: 1e20 })
})

test('score des boss du jour', () => {
  let s = { ...c.freshCoop(NOW), buildings: { perch: 10 } }
  const hp = c.bossToday(s, 'farm', NOW).hp
  s = c.finishBoss(s, 'farm', hp / 2, NOW).coop
  expect(c.bossScore(s, NOW)).toBe(50)
  s = c.finishBoss(s, 'farm', hp, NOW).coop
  expect(c.bossScore(s, NOW)).toBe(150)
  expect(c.bossScore(s, NOW + 86_400_000)).toBe(0)
})

test('hors ligne : jusqu’à 48 h avec les talents', () => {
  const s = { ...c.freshCoop(NOW), perks: ['light-sleep', 'light-sleep-2'], talents: { offline: 24 } }
  expect(c.offlineCap(s)).toBe(48 * 3600)
})

test('les unités de nombres vont au-delà de Tn', async () => {
  const { eggs } = await import('../ui/coop/format.js')
  expect(eggs(2.5e18)).toBe('2,5 Tn')
  expect(eggs(3e21)).toBe('3 Td')
  expect(eggs(4.2e24)).toBe('4,2 Qn')
})

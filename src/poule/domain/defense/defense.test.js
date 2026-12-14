import { expect, it as test } from 'vitest'
import { COLS, MAPS, ROWS, TECH, TOWERS } from '../../config/defense.js'
import * as c from '../coop.js'
import * as E from './engine.js'
import * as P from './progress.js'

const NOW = Date.UTC(2026, 11, 10, 12)
const until = (st, phase, seconds = 300) => {
  for (let i = 0; i < seconds * 30 && st.phase !== phase && !E.isOver(st); i++) E.step(st, 1 / 30)
  return st
}
const run = (st, seconds) => {
  for (let i = 0; i < seconds * 30 && !E.isOver(st); i++) E.step(st, 1 / 30)
  return st
}

test('défense : chaque carte a ses chemins dans le plateau et assez de place pour bâtir', () => {
  for (const map of MAPS) {
    const st = E.newGame(map)
    for (const path of st.paths) expect(path.total > 10).toBe(true)
    let free = 0
    for (let col = 0; col < COLS; col++) for (let r = 0; r < ROWS; r++) if (E.canBuildAt(st, col, r, 'egg')) free++
    expect(free > 40).toBe(true)
  }
})

test('défense : les vagues sont les mêmes pour tous et grossissent', () => {
  const map = MAPS[0]
  expect(JSON.stringify(E.waveOf(map, 5))).toBe(JSON.stringify(E.waveOf(map, 5)))
  const size = (n) => E.waveOf(map, n).reduce((a, g) => a + g.count, 0)
  expect(size(12) > size(2)).toBe(true)
  expect(E.waveOf(map, map.waves).some((g) => g.type === 'king')).toBe(true)
  expect(E.waveOf(MAPS[5], MAPS[5].waves).some((g) => g.type === 'bear')).toBe(true)
})

test('défense : bâtir, améliorer, revendre', () => {
  const st = E.newGame(MAPS[0])
  const gold = st.gold
  expect(E.build(st, 'egg', 1, 3)).toBe(null) // on the path
  const tower = E.build(st, 'egg', 2, 4)
  expect(st.gold).toBe(gold - TOWERS.find((t) => t.id === 'egg').cost[0])
  expect(E.build(st, 'dog', 2, 4)).toBe(null) // taken
  expect(E.upgrade(st, tower.id)).toBe(true)
  expect(tower.level).toBe(2)
  const before = st.gold
  expect(E.sell(st, tower.id)).toBe(true)
  expect(st.gold).toBe(before + Math.floor((75 + 60) * 0.7))
  expect(st.towers.length).toBe(0)
})

test('défense : une poule dorée renforce ses voisines et paie chaque vague', () => {
  const st = E.newGame(MAPS[0], { tech: {} })
  st.gold = 1000
  const egg = E.build(st, 'egg', 2, 4)
  const gold = E.build(st, 'gold', 3, 4)
  expect(egg.aura).toBe(0.1)
  expect(E.towerStats(st, egg).dmg).toBe(12 * 1.1)
  expect(E.towerStats(st, gold).income > 0).toBe(true)
})

test('défense : sans tour, les renards prennent les œufs ; bien défendu, la vague tombe', () => {
  const empty = run(E.newGame(MAPS[0]), 0)
  E.callWave(empty)
  run(empty, 60)
  expect(empty.lives < empty.maxLives).toBe(true)

  const st = E.newGame(MAPS[0])
  st.gold = 2000
  for (const [col, r] of [[2, 4], [5, 4], [5, 6], [3, 8], [4, 9], [0, 3]]) E.build(st, 'egg', col, r)
  E.callWave(st)
  until(st, 'break')
  expect(st.lives).toBe(st.maxLives)
  expect(st.cleared).toBe(1)
  expect(st.phase).toBe('break')
  expect(st.stats.kills > 0).toBe(true)
})

test('défense : appeler la vague en avance rapporte de l’or', () => {
  const st = E.newGame(MAPS[0])
  st.gold = 2000
  for (const [col, r] of [[2, 4], [5, 4], [5, 6], [3, 8]]) E.build(st, 'corn', col, r)
  E.callWave(st)
  until(st, 'break')
  expect(st.phase).toBe('break')
  const gold = st.gold
  expect(E.callWave(st) > 0).toBe(true)
  expect(st.gold > gold).toBe(true)
  expect(st.wave).toBe(2)
})

test('défense : les sorts', () => {
  const st = E.newGame(MAPS[0])
  expect(E.cast(st, 'rain', 1.5, 1)).toBe(false) // not before the first wave
  E.callWave(st)
  run(st, 2)
  const e = st.enemies[0]
  const hp = e.hp
  expect(E.cast(st, 'rain', e.x, e.y)).toBe(true)
  expect(e.hp < hp).toBe(true)
  expect(E.cast(st, 'rain', e.x, e.y)).toBe(false) // cooling down
  expect(E.cast(st, 'cluck')).toBe(true)
})

test('défense : la partie se gagne à la dernière vague, avec des étoiles', () => {
  const st = E.newGame(MAPS[0], { waves: 2 })
  st.gold = 5000
  for (const [col, r] of [[2, 4], [5, 4], [5, 6], [3, 8], [4, 9], [0, 3], [3, 4], [4, 4]]) E.build(st, 'corn', col, r)
  for (const [col, r] of [[2, 2], [0, 4], [7, 5], [1, 8], [3, 11], [6, 11]]) E.build(st, 'egg', col, r)
  for (const t of st.towers) for (let i = 0; i < 3; i++) E.upgrade(st, t.id)
  E.callWave(st)
  run(st, 200)
  expect(st.phase).toBe('won')
  expect(E.starsOf(st)).toBe(3)
})

test('défense : progression, étoiles, médailles, récompenses de la ferme', () => {
  let coop = c.freshCoop(NOW)
  expect(c.validCoop(coop)).toBe(true)
  expect(P.mapOpen(coop, 1)).toBe(false)
  let r = P.finishGame(coop, { mode: 'map', map: 'prairie', won: true, stars: 2, waves: 15, kills: 100 }, NOW)
  coop = r.coop
  expect(r.gains.firstWin).toBe(true)
  expect(r.gains.medals).toBe(2 * 2 + 3)
  expect(coop.grain).toBe(60)
  expect(coop.tickets).toBe(2)
  expect(P.mapOpen(coop, 1)).toBe(true)
  // a third star later: only the new one pays
  r = P.finishGame(coop, { mode: 'map', map: 'prairie', won: true, stars: 3, waves: 15 }, NOW)
  expect(r.gains.medals).toBe(2)
  expect(r.gains.firstWin).toBe(false)
  coop = r.coop
  expect(c.validCoop(coop)).toBe(true)
})

test('défense : atelier, défi du jour une fois, mode infini et classement de la semaine', () => {
  let coop = { ...c.freshCoop(NOW), defense: { ...P.freshDefense(), medals: 10, stars: { prairie: 1 } } }
  coop = P.buyTech(coop, 'start-gold')
  expect(P.techLevel(coop, 'start-gold')).toBe(1)
  expect(coop.defense.medals).toBe(8)
  const daily = P.dailyOf(NOW)
  let r = P.finishGame(coop, { mode: 'daily', map: daily.map.id, won: true, waves: 12 }, NOW)
  expect(r.gains.daily).toBe(true)
  expect(P.finishGame(r.coop, { mode: 'daily', map: daily.map.id, won: true, waves: 12 }, NOW).gains.daily).toBe(false)
  const week = P.defenseWeek(NOW)
  r = P.finishGame(r.coop, { mode: 'endless', map: week.map.id, won: false, waves: 23 }, NOW)
  expect(r.gains.newBest).toBe(true)
  expect(r.gains.tickets).toBe(2)
  expect(P.weekBest(r.coop, NOW)).toBe(23)
  expect(P.defenseEntry(r.coop, 'Théo', NOW).wave).toBe(23)
  expect(c.validCoop(r.coop)).toBe(true)
  expect(TECH.every((t) => P.techCost(c.freshCoop(NOW), t.id) === t.price)).toBe(true)
})

test('défense : le miel se pose sur le chemin, le canard sur l’eau', () => {
  const river = E.newGame(MAPS.find((m) => m.id === 'river'))
  river.gold = 5000
  expect(E.build(river, 'honey', 2, 5)).not.toBe(null) // on the path
  expect(E.build(river, 'honey', 6, 0)).toBe(null) // on grass
  expect(E.build(river, 'egg', 3, 0)).toBe(null) // water
  expect(E.build(river, 'duck', 3, 0)).not.toBe(null)
})

test('défense : les tours se débloquent avec les étoiles', () => {
  const st = E.newGame(MAPS[0], { towers: ['dog', 'egg'] })
  st.gold = 5000
  expect(E.build(st, 'corn', 2, 4)).toBe(null)
  expect(E.build(st, 'egg', 2, 4)).not.toBe(null)
  let coop = c.freshCoop(NOW)
  expect(P.towersOpen(coop)).toEqual(['dog', 'egg', 'corn', 'ice'])
  coop = { ...coop, defense: { ...P.freshDefense(), stars: { prairie: 3, orchard: 3, swamp: 3 } } }
  expect(P.towersOpen(coop).includes('duck')).toBe(true)
  expect(P.nextTower(coop).id).toBe('hive')
})

test('défense : poison, coq qui accélère et démasque, vache qui renvoie', () => {
  const st = E.newGame(MAPS[0])
  st.gold = 9999
  const egg = E.build(st, 'egg', 2, 4)
  const rooster = E.build(st, 'rooster', 3, 4)
  expect(egg.haste).toBe(0.15)
  expect(E.towerStats(st, egg).rate < 0.9).toBe(true)
  expect(rooster && E.towerStats(st, rooster).haste).toBe(0.15)
  E.build(st, 'hive', 2, 2)
  E.build(st, 'cow', 2, 3)
  E.callWave(st)
  run(st, 6)
  expect(st.enemies.some((e) => e.poison) || st.stats.kills > 0).toBe(true)
  expect(st.enemies.every((e) => (e.kicked ?? 0) <= 3)).toBe(true)
})

test('défense : boss par vague et derniers boss', () => {
  expect(E.bossesOf(10, 20)).toEqual(['king'])
  expect(E.bossesOf(20, 30)).toEqual(['eagle'])
  expect(E.bossesOf(30, 30)).toEqual(['king', 'eagle', 'bear'])
  expect(E.bossesOf(7, 20)).toEqual([])
})

test('défense : une carte toutes les 5 vagues, qui met la partie en attente jusqu’au choix', () => {
  const st = E.newGame(MAPS[0])
  st.gold = 5000
  for (const [col, r] of [[2, 4], [5, 4], [5, 6], [3, 8], [4, 9], [0, 3], [3, 4], [4, 4]]) E.build(st, 'corn', col, r)
  for (const t of st.towers) for (let i = 0; i < 2; i++) E.upgrade(st, t.id)
  for (let n = 0; n < 5; n++) {
    E.callWave(st)
    until(st, 'break')
  }
  expect(st.cleared).toBe(5)
  expect(st.draft.length).toBe(3)
  expect(E.canCall(st)).toBe(false)
  const left = st.countdown
  run(st, 3)
  expect(st.countdown).toBe(left)
  const i = st.draft.findIndex((card) => card.id === 'fury')
  const t = st.towers[0]
  const before = E.towerStats(st, t).dmg
  expect(E.pickCard(st, Math.max(0, i))).toBe(true)
  expect(st.draft).toBe(null)
  expect(E.canCall(st)).toBe(true)
  if (i >= 0) expect(E.towerStats(st, t).dmg).toBeGreaterThan(before)
  // A tower card names a tower; the bank doubles interest.
  st.perks.tower.corn = 0.35
  expect(E.towerStats(st, t).dmg).toBeGreaterThan(before * 1.3)
})

test('défense : au niveau 4, deux évolutions au choix', () => {
  const st = E.newGame(MAPS[0])
  st.gold = 5000
  const a = E.build(st, 'dog', 2, 4)
  const b = E.build(st, 'dog', 3, 4)
  for (let i = 0; i < 2; i++) {
    E.upgrade(st, a.id)
    E.upgrade(st, b.id)
  }
  E.upgrade(st, a.id, 'a')
  E.upgrade(st, b.id, 'b')
  expect(a.branch).toBe('a')
  expect(b.branch).toBe('b')
  expect(E.towerStats(st, a).special).toBe(true)
  expect(E.towerStats(st, b).special).toBe(false)
  expect(E.towerStats(st, b).dmg).toBeGreaterThan(E.towerStats(st, a).dmg * 1.7)
  // Soldes: everything cheaper; the sale gives back a share of what was paid.
  st.perks.discount = 0.15
  expect(E.buildCost(st, 'dog')).toBe(Math.round(TOWERS[0].cost[0] * 0.85))
  expect(E.sellValue(st, b)).toBeLessThan(a.spent)
})

test('défense : intérêts, combos, meilleure tour et défis', () => {
  const st = E.newGame(MAPS[0], { waves: 2 })
  st.gold = 5000
  for (const [col, r] of [[2, 4], [5, 4], [5, 6], [3, 8], [4, 9], [0, 3], [3, 4], [4, 4]]) E.build(st, 'corn', col, r)
  for (const t of st.towers) for (let i = 0; i < 3; i++) E.upgrade(st, t.id)
  st.gold = 200
  E.callWave(st)
  until(st, 'break')
  // 5 % of what was kept (the wave's bounties too), 20 at most.
  expect(st.stats.interest).toBeGreaterThanOrEqual(10)
  expect(st.stats.interest).toBeLessThanOrEqual(20)
  E.callWave(st)
  run(st, 200)
  expect(st.phase).toBe('won')
  expect(E.bestTower(st).dealt).toBeGreaterThan(0)
  expect(st.towers.reduce((a, t) => a + t.kills, 0)).toBe(st.stats.kills)
  const ids = P.challengesOf('prairie').map((x) => x.id)
  expect(ids).toEqual(['perfect', 'few', 'nospell'])
  expect(E.challengesMet(st, ids)).toEqual(['perfect', 'nospell'])
})

test('défense : défis, looks et série du défi du jour dans la sauvegarde', () => {
  let coop = c.freshCoop(NOW)
  let r = P.finishGame(coop, { mode: 'map', map: 'prairie', won: true, stars: 3, waves: 15, challenges: ['perfect', 'nospell', 'bogus'] }, NOW)
  expect(r.gains.challenges).toEqual(['perfect', 'nospell'])
  expect(r.gains.medals).toBe(3 * 2 + 3 + 2 * 2)
  r = P.finishGame(r.coop, { mode: 'map', map: 'prairie', won: true, stars: 3, waves: 15, challenges: ['perfect', 'few'] }, NOW)
  expect(r.gains.challenges).toEqual(['few'])
  coop = r.coop
  expect(P.challengesDone(coop, 'prairie').length).toBe(3)
  // looks open with stars
  expect(P.wearSkin(coop, 'dog', 1)).toBe(null)
  coop = { ...coop, defense: { ...coop.defense, stars: { ...coop.defense.stars, orchard: 3, swamp: 3 } } }
  coop = P.wearSkin(coop, 'dog', 1)
  expect(P.skinIcons(coop).dog).toBe('🐩')
  // the streak: two days in a row, then a gap
  const daily = (now) => P.finishGame(coop, { mode: 'daily', map: P.dailyOf(now).map.id, won: true, waves: 12 }, now)
  r = daily(NOW)
  expect(r.gains.streak).toBe(1)
  coop = r.coop
  r = daily(NOW + 86400000)
  expect(r.gains.streak).toBe(2)
  expect(r.gains.medals).toBe(3 + 1)
  coop = r.coop
  expect(P.streakOf(coop, NOW + 3 * 86400000)).toBe(0)
  expect(c.validCoop(coop)).toBe(true)
  // an old save without the new fields stays valid
  const old = { ...coop, defense: { ...coop.defense } }
  delete old.defense.challenges
  delete old.defense.skins
  delete old.defense.streak
  expect(c.validCoop(old)).toBe(true)
  expect(c.validCoop({ ...coop, defense: { ...coop.defense, skins: { dog: 9 } } })).toBe(false)
})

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

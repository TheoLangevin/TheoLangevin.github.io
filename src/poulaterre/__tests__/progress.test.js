import { describe, expect, it } from 'vitest'
import {
  DAILY_PEOPLE,
  FOUND,
  MAX_LEVEL,
  TOTALS,
  acceptDaily,
  acceptQuest,
  checkQuest,
  completeDaily,
  completeQuest,
  currentQuest,
  dailyOf,
  henStats,
  levelForXp,
  localDay,
  newAdventure,
  playtimeLabel,
  questProgress,
  readAdventure,
  recordEvent,
  writeAdventure,
  xpForLevel,
} from '../game/progress.js'
import { DAILY, PEOPLE, QUESTS } from '../game/quests.js'

describe('levels', () => {
  it('need more XP at each level', () => {
    expect(xpForLevel(1)).toBe(0)
    expect(xpForLevel(2)).toBe(30)
    expect(xpForLevel(3)).toBe(115)
    for (let level = 2; level < MAX_LEVEL; level++) {
      expect(xpForLevel(level + 1) - xpForLevel(level)).toBeGreaterThan(xpForLevel(level) - xpForLevel(level - 1))
    }
  })

  it('come from XP, up to the maximum', () => {
    expect(levelForXp(0)).toBe(1)
    expect(levelForXp(29)).toBe(1)
    expect(levelForXp(30)).toBe(2)
    expect(levelForXp(114)).toBe(2)
    expect(levelForXp(115)).toBe(3)
    expect(levelForXp(1e9)).toBe(MAX_LEVEL)
  })

  it('make a hen sturdier and stronger', () => {
    expect(henStats(1)).toEqual({ pvMax: 20, attaque: 3 })
    expect(henStats(5)).toEqual({ pvMax: 44, attaque: 9 })
    expect(henStats(15)).toEqual({ pvMax: 104, attaque: 24 })
    expect(henStats(20)).toEqual({ pvMax: 134, attaque: 31 })
    expect(henStats(25)).toEqual({ pvMax: 164, attaque: 39 })
  })

  it('go up to 25 since the Fermier came back', () => {
    expect(MAX_LEVEL).toBe(25)
    expect(levelForXp(xpForLevel(21))).toBe(21)
    expect(levelForXp(xpForLevel(25) - 1)).toBe(24)
  })
})

describe('quests', () => {
  const doTimes = (adventure, n, type) => {
    let next = adventure
    for (let i = 0; i < n; i++) next = recordEvent(next, { type }, 1)
    return next
  }

  it('start with the rooster’s first quest, waiting to be accepted', () => {
    const adventure = newAdventure()
    expect(currentQuest(adventure).id).toBe('premier-grain')
    expect(adventure.etat).toBe('a-prendre')
  })

  it('count only what happens after accepting, then wait to be handed in', () => {
    let adventure = doTimes(newAdventure(), 4, 'tas')
    adventure = acceptQuest(adventure)
    expect(questProgress(adventure, 1)).toEqual({ count: 0, need: 5, done: false })
    adventure = doTimes(adventure, 4, 'tas')
    expect(adventure.etat).toBe('en-cours')
    adventure = recordEvent(adventure, { type: 'tas' }, 1)
    expect(adventure.etat).toBe('a-rendre')
    const { adventure: next, reward } = completeQuest(adventure)
    expect(reward).toEqual({ xp: 20, graines: 5 })
    expect(next).toMatchObject({ quete: 1, etat: 'a-prendre' })
    expect(currentQuest(next).id).toBe('menace-rousse')
  })

  it('count golden feathers found before the quest, each feather once', () => {
    let adventure = { ...newAdventure(), quete: QUESTS.findIndex((q) => q.id === 'plumes-destin') }
    for (const id of ['p1', 'p2', 'p2', 'p5']) adventure = recordEvent(adventure, { type: 'plume', id }, 1)
    expect(adventure.plumes).toEqual(['p1', 'p2', 'p5'])
    adventure = checkQuest(acceptQuest(adventure), 1)
    expect(adventure.etat).toBe('a-rendre')
  })

  it('give a title for beating Goupil, then send the hen to Mémé Pintade', () => {
    let adventure = { ...newAdventure(), quete: QUESTS.findIndex((q) => q.id === 'goupil') }
    adventure = recordEvent(acceptQuest(adventure), { type: 'goupil' }, 6)
    const { adventure: done, reward } = completeQuest(adventure)
    expect(reward.titre).toBe('Fléau des Goupils')
    expect(done.titre).toBe('Fléau des Goupils')
    expect(currentQuest(done)).toMatchObject({ id: 'au-dela-du-portail', donneur: 'archibald', rendu: 'pintade' })
  })

  it('count a meeting or a place reached, even before the quest', () => {
    let adventure = { ...newAdventure(), quete: QUESTS.findIndex((q) => q.id === 'au-dela-du-portail') }
    adventure = acceptQuest(adventure)
    adventure = recordEvent(adventure, { type: 'rencontre', id: 'pintade' }, 6)
    expect(adventure.etat).toBe('a-rendre')
    let maze = { ...newAdventure(), quete: QUESTS.findIndex((q) => q.id === 'coeur-du-labyrinthe') }
    maze = recordEvent(maze, { type: 'lieu', id: 'coeur' }, 8)
    expect(checkQuest(acceptQuest(maze), 8).etat).toBe('a-rendre')
  })

  it('after Corbak, give the second title and send the hen into the Silo, to Pépin', () => {
    let adventure = { ...newAdventure(), quete: QUESTS.findIndex((q) => q.id === 'corbak') }
    adventure = recordEvent(acceptQuest(adventure), { type: 'corbak' }, 10)
    const { adventure: done, reward } = completeQuest(adventure)
    expect(reward.titre).toBe('Briseuse de Corbeaux')
    expect(currentQuest(done)).toMatchObject({ id: 'porte-du-silo', donneur: 'pintade', rendu: 'pepin' })
  })

  it('count the notes of the Fermier found anywhere in the Silo, even before the quest', () => {
    let adventure = { ...newAdventure(), quete: QUESTS.findIndex((q) => q.id === 'carnet-du-fermier') }
    for (const id of ['na1', 'nb2', 'nb2', 'nb3']) adventure = recordEvent(adventure, { type: 'note', id }, 12)
    adventure = acceptQuest(adventure)
    expect(questProgress(adventure, 12)).toEqual({ count: 3, need: 4, done: false })
    adventure = recordEvent(adventure, { type: 'note', id: 'nb4' }, 12)
    expect(adventure.etat).toBe('a-rendre')
  })

  it('keep each lever pulled once', () => {
    let adventure = newAdventure()
    for (const id of ['silo-2:l1', 'silo-2:l1', 'silo-1:l1']) adventure = recordEvent(adventure, { type: 'levier', id }, 11)
    expect(adventure.leviers).toEqual(['silo-2:l1', 'silo-1:l1'])
  })

  it('after Dame Fouine, give the third title and send the hen after the Grand-Duc, to Barnabé', () => {
    let adventure = { ...newAdventure(), quete: QUESTS.findIndex((q) => q.id === 'dame-fouine') }
    adventure = recordEvent(acceptQuest(adventure), { type: 'fouine' }, 14)
    const { adventure: done, reward } = completeQuest(adventure)
    expect(reward.titre).toBe('Gardienne du Demi-Grain')
    expect(currentQuest(done)).toMatchObject({ id: 'sur-la-piste', donneur: 'gaston', rendu: 'barnabe' })
  })

  it('count the pages of the almanac found anywhere at the Ferme, even before the quest', () => {
    let adventure = { ...newAdventure(), quete: QUESTS.findIndex((q) => q.id === 'almanach') }
    for (const id of ['a1', 'a3', 'a3', 'a5', 'a2']) adventure = recordEvent(adventure, { type: 'almanach', id }, 16)
    expect(checkQuest(acceptQuest(adventure), 16).etat).toBe('a-rendre')
  })

  it('bring the Grain Sacré back to Archibald, who then sends the hen to the Fermier’s house', () => {
    let adventure = { ...newAdventure(), quete: QUESTS.findIndex((q) => q.id === 'retour-du-grain'), rencontres: ['archibald', 'barnabe'] }
    expect(currentQuest(adventure)).toMatchObject({ donneur: 'barnabe', rendu: 'archibald' })
    // Archibald was met long ago: the quest only asks to walk back to him.
    adventure = checkQuest(acceptQuest(adventure), 18)
    expect(adventure.etat).toBe('a-rendre')
    const { adventure: done, reward } = completeQuest(adventure)
    expect(reward.titre).toBe('Reine du Grain Sacré')
    expect(currentQuest(done)).toMatchObject({ id: 'lumiere-chez-le-fermier', donneur: 'archibald', rendu: 'mistigri' })
  })

  it('count the Fermier’s letters found anywhere in his house', () => {
    let adventure = { ...newAdventure(), quete: QUESTS.findIndex((q) => q.id === 'courrier') }
    for (const id of ['m2', 'm4', 'm1', 'm5']) adventure = recordEvent(adventure, { type: 'lettre', id }, 20)
    expect(checkQuest(acceptQuest(adventure), 20).etat).toBe('a-rendre')
  })

  it('end after Brutus, with the fifth title', () => {
    let adventure = { ...newAdventure(), quete: QUESTS.length - 1 }
    expect(currentQuest(adventure).id).toBe('brutus')
    adventure = recordEvent(acceptQuest(adventure), { type: 'brutus' }, 22)
    const { adventure: done, reward } = completeQuest(adventure)
    expect(reward.titre).toBe('Ennemie de la Casserole')
    expect(currentQuest(done)).toBeNull()
    expect(completeQuest(done).reward).toBeNull()
  })

  it('give every quest a giver who exists and a goal the game counts', () => {
    const counted = TOTALS
    const absolute = [...FOUND, 'niveau', 'rencontre', 'lieu']
    for (const quest of QUESTS) {
      expect(PEOPLE[quest.donneur]).toBeTruthy()
      expect(PEOPLE[quest.rendu ?? quest.donneur]).toBeTruthy()
      expect([...counted, ...absolute]).toContain(quest.objectif.type)
      expect(quest.objectif.n).toBeGreaterThan(0)
    }
    expect(new Set(QUESTS.map((q) => q.id)).size).toBe(QUESTS.length)
  })
})

describe('the saved adventure', () => {
  it('survives a round trip through its saved form', () => {
    let adventure = recordEvent(acceptQuest(newAdventure()), { type: 'tas' }, 1)
    adventure = recordEvent(recordEvent(adventure, { type: 'page', id: 'g2' }, 1), { type: 'zone', id: 'champs' }, 1)
    adventure = recordEvent(recordEvent(adventure, { type: 'note', id: 'nb1' }, 1), { type: 'levier', id: 'silo-1:l1' }, 1)
    adventure = recordEvent(adventure, { type: 'souris' }, 1)
    adventure = { ...adventure, zone: 'silo-2', pos: { x: 4, y: 9 } }
    expect(readAdventure(writeAdventure(adventure))).toEqual(adventure)
  })

  it('reads anything, even nothing or garbage, as a valid adventure', () => {
    expect(readAdventure(undefined)).toEqual(newAdventure())
    expect(readAdventure('{oops')).toEqual(newAdventure())
    const odd = readAdventure(JSON.stringify({ quete: 99, etat: 'hm', plumes: ['p1', 3], pos: { x: 'a' } }))
    expect(odd).toMatchObject({ quete: QUESTS.length, etat: 'a-prendre', plumes: ['p1'], pos: null })
  })
})

describe('daily chores', () => {
  const met = { ...newAdventure(), rencontres: ['archibald', 'pintade', 'gaston'] }
  const day = '2026-12-03'

  it('come only from people already met, one a day, the same all day long', () => {
    expect(dailyOf(newAdventure(), 'archibald', day)).toBeNull()
    expect(dailyOf(met, 'barnabe', day)).toBeNull()
    const chore = dailyOf(met, 'pintade', day)
    expect(chore).toMatchObject({ etat: 'a-prendre', count: 0 })
    expect(DAILY.pintade).toContain(chore.chore)
    expect(dailyOf(met, 'pintade', day).chore).toBe(chore.chore)
  })

  it('change from one day to the next, for someone with several', () => {
    const days = Array.from({ length: 12 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`)
    const picked = new Set(days.map((d) => dailyOf(met, 'pintade', d).chore.id))
    expect(picked.size).toBeGreaterThan(1)
  })

  it('count from the moment accepted, then wait to be handed in, once a day', () => {
    const { chore } = dailyOf(met, 'gaston', day)
    let adventure = { ...met, totaux: { ...met.totaux, [chore.type]: 4 } }
    adventure = acceptDaily(adventure, 'gaston', day)
    expect(dailyOf(adventure, 'gaston', day)).toMatchObject({ etat: 'en-cours', count: 0 })
    for (let i = 0; i < chore.n; i++) adventure = recordEvent(adventure, { type: chore.type }, 12)
    expect(dailyOf(adventure, 'gaston', day).etat).toBe('a-rendre')
    const { adventure: done, reward } = completeDaily(adventure, 'gaston', day)
    expect(reward).toEqual(chore.recompense)
    expect(dailyOf(done, 'gaston', day).etat).toBe('faite')
    expect(completeDaily(done, 'gaston', day).reward).toBeNull()
    expect(dailyOf(done, 'gaston', '2026-12-04').etat).toBe('a-prendre')
  })

  it('survive the save, and garbage reads as no chores', () => {
    const adventure = acceptDaily(met, 'archibald', day)
    expect(readAdventure(writeAdventure(adventure)).jour).toEqual(adventure.jour)
    expect(readAdventure(JSON.stringify({ jour: { date: 'hier', quetes: {} } })).jour).toBeNull()
    expect(readAdventure(JSON.stringify({ jour: { date: day, quetes: { inconnu: { etat: 'faite' }, pintade: { etat: 'oui' } } } })).jour).toEqual({ date: day, quetes: {} })
  })

  it('ask for things the game counts, from people of the story', () => {
    for (const person of DAILY_PEOPLE) {
      expect(PEOPLE[person]).toBeTruthy()
      for (const chore of DAILY[person]) {
        expect(TOTALS).toContain(chore.type)
        expect(chore.n).toBeGreaterThan(0)
        expect(chore.recompense.xp).toBeGreaterThan(0)
      }
    }
    expect(localDay(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})

describe('play time', () => {
  it('reads as minutes, then hours and minutes', () => {
    expect(playtimeLabel(0)).toBe('0 min')
    expect(playtimeLabel(42 * 60 + 59)).toBe('42 min')
    expect(playtimeLabel(3 * 3600 + 5 * 60)).toBe('3 h 05')
  })

  it('is kept in the saved adventure, and garbage reads as nothing played', () => {
    expect(readAdventure(writeAdventure({ ...newAdventure(), temps: 7200 })).temps).toBe(7200)
    expect(readAdventure(JSON.stringify({ temps: -3 })).temps).toBe(0)
    expect(readAdventure(JSON.stringify({ temps: 'beaucoup' })).temps).toBe(0)
  })
})

import { describe, expect, it } from 'vitest'
import { JOURNAL_CHAPTERS, LEVER_COUNT, journalOf } from '../game/journal.js'
import { acceptQuest, newAdventure } from '../game/progress.js'
import { CHAPTERS, NOTES, PAGES, QUESTS } from '../game/quests.js'

const at = (questId, more = {}) => ({ ...newAdventure(), quete: QUESTS.findIndex((q) => q.id === questId), ...more })

describe('the journal', () => {
  it('starts with the first quest of chapter I and nothing else told', () => {
    const j = journalOf(newAdventure(), 1)
    expect(j.chapitres).toHaveLength(1)
    expect(j.chapitres[0]).toMatchObject({ numero: 'Chapitre I', quetes: [{ titre: 'Le Premier Grain', etat: 'a-prendre' }] })
    expect(j.chapitres[0].inconnues).toBe(5)
    expect(j.titres).toEqual([])
    expect(j.grimoire).toBeNull()
    expect(j.carnet).toBeNull()
    expect(j.trouvailles.map((f) => f.nom)).toEqual(['Plumes dorées'])
  })

  it('shows the quest under way with its progress', () => {
    const j = journalOf(acceptQuest(newAdventure()), 1)
    expect(j.chapitres[0].quetes[0]).toMatchObject({ etat: 'en-cours', progres: '0/5 tas picorés' })
  })

  it('lists the quests done chapter by chapter, and the titles earned', () => {
    const j = journalOf(at('souris-grises', { zonesVues: ['basse-cour', 'champs', 'silo-1'] }), 11)
    expect(j.chapitres.map((c) => c.numero)).toEqual(['Chapitre I', 'Chapitre II', 'Chapitre III'])
    expect(j.chapitres[0].quetes.every((q) => q.etat === 'faite')).toBe(true)
    expect(j.chapitres[0].inconnues).toBe(0)
    expect(j.chapitres[2].quetes.map((q) => q.etat)).toEqual(['faite', 'a-prendre'])
    expect(j.titres).toEqual(['Fléau des Goupils', 'Briseuse de Corbeaux'])
  })

  it('gives the pages and notes found, in reading order, and how many are left', () => {
    const adventure = at('souris-grises', { pages: ['g4', 'g1'], notes: ['nb2'], zonesVues: ['champs', 'silo-1'] })
    const j = journalOf(adventure, 11)
    expect(j.grimoire).toEqual({ lues: PAGES.slice(0, 2), total: PAGES.length, ou: 'dans les Champs de Maïs' })
    expect(j.carnet.lues).toEqual([NOTES[0]])
    expect(j.trouvailles.find((f) => f.nom === 'Leviers')).toMatchObject({ trouvees: 0, total: LEVER_COUNT })
    expect(LEVER_COUNT).toBe(4)
  })

  it('lists places once their zone is seen, reached or not', () => {
    const j = journalOf({ ...newAdventure(), zonesVues: ['champs'], lieux: ['coeur'] }, 6)
    expect(j.lieux).toEqual([{ nom: 'Le cœur du labyrinthe', atteint: true }])
  })

  it('opens the almanac once the Ferme is seen', () => {
    const j = journalOf(at('almanach', { almanach: ['a2'], zonesVues: ['ferme'] }), 16)
    expect(j.almanach.lues).toHaveLength(1)
    expect(j.chapitres.at(-1).numero).toBe('Chapitre IV')
    expect(j.lieux.map((l) => l.nom)).toContain('Le vieux chêne du Grand-Duc')
  })

  it('keeps the Fermier’s letters once his house is seen', () => {
    const j = journalOf(at('courrier', { lettres: ['m3', 'm1'], zonesVues: ['maison'] }), 20)
    expect(j.courrier.lues).toHaveLength(2)
    expect(j.chapitres.at(-1).numero).toBe('Saison 2 · Chapitre V')
    expect(j.trouvailles.map((f) => f.nom)).toContain('Lettres du Fermier')
  })

  it('lists today’s chores of the people met', () => {
    const j = journalOf({ ...newAdventure(), rencontres: ['archibald', 'pintade'] }, 6, '2026-12-03')
    expect(j.corvees.map((c) => c.qui)).toEqual(['Archibald', 'Mémé Pintade'])
    expect(j.corvees[0]).toMatchObject({ etat: 'a-prendre', progres: null })
    expect(journalOf(newAdventure(), 1, '2026-12-03').corvees).toEqual([])
  })

  it('knows every chapter of the story', () => {
    expect(JOURNAL_CHAPTERS.every((key) => CHAPTERS[key])).toBe(true)
    expect(JOURNAL_CHAPTERS).toHaveLength(Object.keys(CHAPTERS).length)
  })
})

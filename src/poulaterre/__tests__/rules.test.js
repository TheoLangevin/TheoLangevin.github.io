import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { NAME_MAX, NAME_MIN, PLUMAGES, START } from '../config.js'

/**
 * database.rules.json repeats a few values of config.js (the database cannot
 * read our code). These checks fail when one side changes without the other.
 */
const rules = JSON.parse(readFileSync(new URL('../../../database.rules.json', import.meta.url), 'utf8')).rules
const hen = rules.joueurs.$uid

describe('database rules match the game', () => {
  it('allow exactly the plumages of the game', () => {
    const listed = hen.couleur['.validate'].match(/\^\((.+)\)\$/)[1].split('|')
    expect(listed.sort()).toEqual(PLUMAGES.map((plumage) => plumage.id).sort())
  })

  it('use the same name lengths', () => {
    expect(hen.nom['.validate']).toContain(`length >= ${NAME_MIN}`)
    expect(hen.nom['.validate']).toContain(`length <= ${NAME_MAX}`)
  })

  it('start a hen where the game does', () => {
    for (const field of ['niveau', 'xp', 'graines']) {
      expect(hen[field]['.validate']).toContain(`newData.val() === ${START[field]})`)
    }
  })

  it('require every field a new hen gets', () => {
    for (const field of ['nom', 'couleur', ...Object.keys(START), 'creeLe', 'majLe']) {
      expect(hen['.validate']).toContain(`'${field}'`)
    }
  })

  it('keep everything else closed', () => {
    expect(Object.keys(rules).sort()).toEqual(['config', 'joueurs', 'noms'])
    expect(rules['.read']).toBeUndefined()
    expect(rules['.write']).toBeUndefined()
  })
})

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { NAME_MAX, NAME_MIN, PLUMAGES, START } from '../config.js'
import { ADVENTURE_MAX } from '../domain/profile.js'
import { MAX_LEVEL } from '../game/progress.js'
import { ZONES } from '../world/zones.js'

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

  it('cap levels and the saved adventure like the game does', () => {
    expect(hen.niveau['.validate']).toContain(`newData.val() <= ${MAX_LEVEL}`)
    expect(hen.aventure['.validate']).toContain(`length <= ${ADVENTURE_MAX}`)
  })

  it('never let a level go down or XP shrink', () => {
    expect(hen.niveau['.validate']).toContain('newData.val() >= data.val()')
    expect(hen.xp['.validate']).toContain('newData.val() >= data.val()')
  })

  it('refuse writes closer than a second apart', () => {
    expect(hen['.validate']).toContain("now - data.child('majLe').val() >= 1000")
  })

  it('require every field a new hen gets', () => {
    for (const field of ['nom', 'couleur', ...Object.keys(START), 'creeLe', 'majLe']) {
      expect(hen['.validate']).toContain(`'${field}'`)
    }
  })

  it('let hens be present only in the zones of the game, as themselves', () => {
    const zone = rules.zones.$zone
    const listed = zone['.validate'].match(/\^\((.+)\)\$/)[1].split('|')
    expect(listed.sort()).toEqual(Object.keys(ZONES).sort())
    const present = zone.presents.$uid
    expect(present['.write']).toContain('auth.uid === $uid')
    expect(present.nom['.validate']).toContain("root.child('joueurs').child(auth.uid).child('nom')")
    expect(present.couleur['.validate']).toContain("root.child('joueurs').child(auth.uid).child('couleur')")
    expect(present.niveau['.validate']).toContain(`newData.val() <= ${MAX_LEVEL}`)
    expect(present.t['.validate']).toBe('newData.val() === now')
    expect(present['.validate']).toContain("now - data.child('t').val() >= 250")
    expect(present.$autre['.validate']).toBe(false)
    expect(zone.presents['.read']).toBe('auth != null')
    // Every map fits the coordinates the rules accept.
    for (const z of Object.values(ZONES)) expect(Math.max(z.rows.length, z.rows[0].length)).toBeLessThanOrEqual(64)
  })

  it('keep everything else closed', () => {
    expect(Object.keys(rules).sort()).toEqual(['config', 'joueurs', 'noms', 'zones'])
    expect(rules['.read']).toBeUndefined()
    expect(rules['.write']).toBeUndefined()
  })
})

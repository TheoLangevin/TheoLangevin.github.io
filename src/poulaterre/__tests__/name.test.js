import { describe, expect, it } from 'vitest'
import { checkName, nameKey, tidyName } from '../domain/name.js'

describe('hen names', () => {
  it('tidies spaces and accented letters', () => {
    expect(tidyName('  Cocotte   la  Brave ')).toBe('Cocotte la Brave')
    // "é" typed as e + combining accent becomes the single letter é.
    expect(tidyName('Présidente')).toBe('Présidente')
    expect(tidyName(null)).toBe('')
  })

  it('accepts letters, digits, spaces, apostrophes, hyphens and underscores', () => {
    for (const name of ['Cocotte la Brave', 'Poule-42', 'Plume_d’Or', "Reine d'Ailes", 'Ébouriffée']) {
      expect(checkName(name)).toEqual({ ok: true, name })
    }
  })

  it('refuses names too short or too long', () => {
    expect(checkName('Po').ok).toBe(false)
    expect(checkName('  Po  ').ok).toBe(false)
    expect(checkName('Pou').ok).toBe(true)
    expect(checkName('A'.repeat(16)).ok).toBe(true)
    expect(checkName('A'.repeat(17)).ok).toBe(false)
  })

  it('refuses characters a database key cannot hold, and other symbols', () => {
    for (const name of ['Poule.com', 'Poule#1', 'Poule$', 'Po[ule]', 'Poule/Coq', 'Poule!', 'Poule 🐔']) {
      expect(checkName(name).ok).toBe(false)
    }
  })

  it('wants a letter or a digit first', () => {
    expect(checkName('-Poule').error).toContain('commencer')
    expect(checkName('Poule!').error).toContain('Lettres')
  })

  it('makes one key per name, case aside', () => {
    expect(nameKey(' Cocotte  la Brave ')).toBe('cocotte la brave')
    expect(nameKey('ÉBOURIFFÉE')).toBe(nameKey('ébouriffée'))
  })
})

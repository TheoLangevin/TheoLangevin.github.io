import { describe, expect, it } from 'vitest'
import { HEN, henPalette } from '../art/hen.js'
import { PLUMAGES } from '../config.js'

describe('the hen sprite', () => {
  it('is a full rectangle of pixels', () => {
    expect(HEN.rows).toHaveLength(HEN.height)
    for (const row of HEN.rows) expect(row).toHaveLength(HEN.width)
  })

  it('has a colour for every pixel, whatever the plumage', () => {
    const keys = new Set(HEN.rows.join('').replaceAll('.', ''))
    for (const plumage of PLUMAGES) {
      const palette = henPalette(plumage.id)
      for (const key of keys) expect(palette[key]).toMatch(/^#[0-9a-f]{6}$/)
    }
  })
})

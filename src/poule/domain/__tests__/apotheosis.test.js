import { describe, expect, it } from 'vitest'
import { APEX_CROWN, APEX_HEN, APEX_ITEMS } from '../../config/apotheosis.js'
import { HEN_MAX_LEVEL, TROPHIES } from '../../config/coop.js'
import { PLATINUM } from '../../config/legend.js'
import { UPGRADES } from '../../config/upgrades.js'
import * as c from '../coop.js'

const NOW = Date.UTC(2026, 11, 17, 12)

/** A legend with every platinum trophy but one. */
const almost = () => ({
  ...c.freshCoop(NOW),
  lifetime: 1e17,
  total: 1e17,
  trophies: TROPHIES.map((t) => t.id),
  legendAt: NOW - 86_400_000,
  legendSeen: true,
  platinum: PLATINUM.slice(0, -1).map((t) => t.id),
})

describe('Apothéose', () => {
  it('arrive avec le dernier trophée de platine, une seule fois', () => {
    const coop = almost()
    expect(c.validCoop(coop)).toBe(true)
    expect(c.refresh(coop, NOW).apex).toBe(false)
    const last = PLATINUM[PLATINUM.length - 1]
    const { coop: after, apex } = c.refresh({ ...coop, platinum: [...coop.platinum, last.id] }, NOW)
    expect(apex).toBe(true)
    expect(after.apexAt).toBe(NOW)
    expect(after.apexSeen).toBe(false)
    expect(after.hens[APEX_HEN]).toBe(HEN_MAX_LEVEL)
    expect(c.validCoop(after)).toBe(true)
    expect(c.refresh(after, NOW + 1000).apex).toBe(false)
    expect(c.refresh(after, NOW + 1000).coop.apexAt).toBe(NOW)
  })

  it('la couronne double toute la production', () => {
    const base = { ...almost(), platinum: PLATINUM.map((t) => t.id), buildings: { nest: 10 } }
    const crowned = { ...base, apexAt: NOW }
    expect(Math.abs(c.production(crowned) / c.production(base) - APEX_CROWN) < 1e-9).toBe(true)
  })

  it('ses objets de route existent, cachés et jamais vendus', () => {
    for (const id of APEX_ITEMS) {
      const item = UPGRADES.find((u) => u.id === id)
      expect(Boolean(item && item.secret && item.exclusive && item.apex)).toBe(true)
    }
  })

  it('une ancienne sauvegarde sans Apothéose reste valide', () => {
    const old = { ...almost() }
    delete old.apexAt
    delete old.apexSeen
    const up = c.upgradeCoop(old)
    expect(up.apexAt).toBe(0)
    expect(c.validCoop(up)).toBe(true)
  })
})

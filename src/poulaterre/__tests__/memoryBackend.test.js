import { describe, expect, it } from 'vitest'
import { START } from '../config.js'
import { createMemoryBackend } from '../backend/memoryBackend.js'

const ALICE = { uid: 'alice' }
const BOB = { uid: 'bob' }

describe('memory backend (the contract both backends follow)', () => {
  it('has no hen until one hatches, then keeps it', async () => {
    const backend = createMemoryBackend({ now: () => 1000 })
    expect(await backend.loadHen('alice')).toBeNull()
    const hen = await backend.createHen('alice', { nom: '  Cocotte  ', couleur: 'doree' })
    expect(hen).toEqual({ nom: 'Cocotte', couleur: 'doree', ...START, creeLe: 1000, majLe: 1000 })
    expect(await backend.loadHen('alice')).toEqual(hen)
  })

  it('keeps names unique, case aside', async () => {
    const backend = createMemoryBackend()
    await backend.createHen(ALICE.uid, { nom: 'Cocotte', couleur: 'rousse' })
    expect(await backend.isNameFree('COCOTTE', BOB.uid)).toBe(false)
    expect(await backend.isNameFree('Cocotte', ALICE.uid)).toBe(true)
    await expect(backend.createHen(BOB.uid, { nom: 'cocotte', couleur: 'noire' })).rejects.toThrow('déjà gravé')
  })

  it('frees the old name on a rename, and lets a hen change only the case of hers', async () => {
    let clock = 1
    const backend = createMemoryBackend({ now: () => clock++ })
    const hen = await backend.createHen(ALICE.uid, { nom: 'Cocotte', couleur: 'rousse' })
    const renamed = await backend.updateHen(ALICE.uid, hen, { nom: 'Plume', couleur: 'bleue' })
    expect(renamed).toMatchObject({ nom: 'Plume', couleur: 'bleue', creeLe: hen.creeLe, niveau: 1 })
    expect(renamed.majLe).toBeGreaterThan(hen.majLe)
    expect(await backend.isNameFree('Cocotte', BOB.uid)).toBe(true)
    expect(await backend.isNameFree('Plume', BOB.uid)).toBe(false)
    const recased = await backend.updateHen(ALICE.uid, renamed, { nom: 'PLUME', couleur: 'bleue' })
    expect(recased.nom).toBe('PLUME')
    expect(await backend.isNameFree('plume', BOB.uid)).toBe(false)
  })

  it('refuses a bad name or an unknown plumage', async () => {
    const backend = createMemoryBackend()
    await expect(backend.createHen(ALICE.uid, { nom: 'P', couleur: 'rousse' })).rejects.toThrow('Trop court')
    await expect(backend.createHen(ALICE.uid, { nom: 'Poule', couleur: 'arc-en-ciel' })).rejects.toThrow('plumage')
    expect(await backend.loadHen(ALICE.uid)).toBeNull()
  })

  it('tells listeners who is signed in', async () => {
    const backend = createMemoryBackend()
    const seen = []
    backend.onUserChanged((user) => seen.push(user?.uid ?? null))
    await Promise.resolve()
    await backend.signIn()
    await backend.signOut()
    expect(seen).toEqual([null, 'demo', null])
  })

  it('reports the switch of the game', async () => {
    const backend = createMemoryBackend()
    expect(await backend.getConfig()).toMatchObject({ pret: true, ouvert: true })
    backend.setConfig({ ouvert: false, message: 'Le Fermier fait sa ronde.' })
    expect(await backend.getConfig()).toMatchObject({ ouvert: false, message: 'Le Fermier fait sa ronde.' })
  })
})

import { QUESTS } from '../game/quests.js'
import { BASSE_COUR } from './basseCour.js'
import { CHAMPS } from './champs.js'

/** Every zone of the world, by id. */
export const ZONES = Object.freeze({ [BASSE_COUR.id]: BASSE_COUR, [CHAMPS.id]: CHAMPS })

export const zoneById = (id) => ZONES[id] ?? BASSE_COUR

const AFTER_GOUPIL = QUESTS.findIndex((quest) => quest.id === 'goupil') + 1

/**
 * Whether a hen may take an exit now: the east gate of the Basse-cour opens
 * once Goupil le Fourbe is beaten and the quest handed in. { ok, raison }.
 */
export function exitOpen(zoneId, char, adventure) {
  if (zoneId === BASSE_COUR.id && char === '>' && adventure.quete < AFTER_GOUPIL) {
    return {
      ok: false,
      raison: 'Le portail de l’est reste fermé. Archibald dit qu’il s’ouvrira quand Goupil le Fourbe sera vaincu.',
    }
  }
  return { ok: true }
}

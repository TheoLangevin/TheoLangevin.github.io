import { QUESTS } from '../game/quests.js'
import { BASSE_COUR } from './basseCour.js'
import { CHAMPS } from './champs.js'
import { SILO_1, SILO_2, SILO_3 } from './silo.js'

/** Every zone of the world, by id. */
export const ZONES = Object.freeze(
  Object.fromEntries([BASSE_COUR, CHAMPS, SILO_1, SILO_2, SILO_3].map((zone) => [zone.id, zone])),
)

export const zoneById = (id) => ZONES[id] ?? BASSE_COUR

const AFTER_GOUPIL = QUESTS.findIndex((quest) => quest.id === 'goupil') + 1
const SILO_DOOR = QUESTS.findIndex((quest) => quest.id === 'porte-du-silo')

/**
 * Whether a hen may take an exit now ({ ok, raison }): the east gate of the
 * Basse-cour opens once Goupil le Fourbe is beaten and the quest handed in;
 * the door of the Silo, once Mémé Pintade has given the oil (her quest
 * accepted). Inside the Silo, grilles and levers do the guarding (sim.js).
 */
export function exitOpen(zoneId, char, adventure) {
  if (zoneId === BASSE_COUR.id && char === '>' && adventure.quete < AFTER_GOUPIL) {
    return {
      ok: false,
      raison: 'Le portail de l’est reste fermé. Archibald dit qu’il s’ouvrira quand Goupil le Fourbe sera vaincu.',
    }
  }
  if (zoneId === CHAMPS.id && char === 'D') {
    const oiled = adventure.quete > SILO_DOOR || (adventure.quete === SILO_DOOR && adventure.etat !== 'a-prendre')
    if (adventure.quete < SILO_DOOR) {
      return { ok: false, raison: 'La porte du Silo est fermée par une énorme serrure rouillée. On dit que Corbak le Noir en garde la clé.' }
    }
    if (!oiled) {
      return { ok: false, raison: 'La clé est à toi, mais la serrure grince et résiste. Mémé Pintade aurait de l’huile.' }
    }
  }
  return { ok: true }
}

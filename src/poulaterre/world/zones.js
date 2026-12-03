import { QUESTS } from '../game/quests.js'
import { BASSE_COUR } from './basseCour.js'
import { CHAMPS } from './champs.js'
import { FERME } from './ferme.js'
import { CAVE, MAISON } from './maison.js'
import { SILO_1, SILO_2, SILO_3 } from './silo.js'

/** Every zone of the world, by id. */
export const ZONES = Object.freeze(
  Object.fromEntries([BASSE_COUR, CHAMPS, SILO_1, SILO_2, SILO_3, FERME, MAISON, CAVE].map((zone) => [zone.id, zone])),
)

export const zoneById = (id) => ZONES[id] ?? BASSE_COUR

const AFTER_GOUPIL = QUESTS.findIndex((quest) => quest.id === 'goupil') + 1
const SILO_DOOR = QUESTS.findIndex((quest) => quest.id === 'porte-du-silo')
const FARM_PATH = QUESTS.findIndex((quest) => quest.id === 'sur-la-piste')
const HOUSE_DOOR = QUESTS.findIndex((quest) => quest.id === 'lumiere-chez-le-fermier')

/** Whether the quest at `index` was accepted (or is behind the hen already). */
const taken = (adventure, index) => adventure.quete > index || (adventure.quete === index && adventure.etat !== 'a-prendre')

/**
 * Whether a hen may take an exit now ({ ok, raison }): the east gate of the
 * Basse-cour opens once Goupil le Fourbe is beaten and the quest handed in;
 * the door of the Silo, once Mémé Pintade has given the oil (her quest
 * accepted); the old path to the Ferme Abandonnée, once Gaston has sent the
 * hen after the Grand-Duc; the Fermier's door, once Archibald has sent her
 * to see what he is up to. Inside the Silo, grilles and levers do the
 * guarding; inside the house, the Fermier himself (sim.js).
 */
export function exitOpen(zoneId, char, adventure) {
  if (zoneId === BASSE_COUR.id && char === '>' && adventure.quete < AFTER_GOUPIL) {
    return {
      ok: false,
      raison: 'Le portail de l’est reste fermé. Archibald dit qu’il s’ouvrira quand Goupil le Fourbe sera vaincu.',
    }
  }
  if (zoneId === CHAMPS.id && char === '>' && !taken(adventure, FARM_PATH)) {
    return {
      ok: false,
      raison:
        adventure.quete < FARM_PATH
          ? 'Un vieux chemin s’enfonce vers l’est, mangé par les ronces. Mémé Pintade dit que personne n’y va plus depuis que le Fermier est parti.'
          : 'Les ronces frémissent mais ne s’écartent pas encore. Gaston, dans le Silo, sait peut-être où mène ce chemin.',
    }
  }
  if (zoneId === FERME.id && char === 'D' && !taken(adventure, HOUSE_DOOR)) {
    return {
      ok: false,
      raison:
        adventure.quete < HOUSE_DOOR
          ? 'La porte de la maison du Fermier est fermée. Derrière les volets, rien ne bouge. Pour l’instant.'
          : 'Une lanterne brille derrière les volets… Archibald voudra sûrement savoir ce qui se passe ici.',
    }
  }
  if (zoneId === CHAMPS.id && char === 'D') {
    const oiled = taken(adventure, SILO_DOOR)
    if (adventure.quete < SILO_DOOR) {
      return { ok: false, raison: 'La porte du Silo est fermée par une énorme serrure rouillée. On dit que Corbak le Noir en garde la clé.' }
    }
    if (!oiled) {
      return { ok: false, raison: 'La clé est à toi, mais la serrure grince et résiste. Mémé Pintade aurait de l’huile.' }
    }
  }
  return { ok: true }
}

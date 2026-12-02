import { START, isPlumage } from '../config.js'
import { checkName } from './name.js'

/**
 * A player's hen, as stored at /joueurs/{uid}:
 *   nom, couleur            chosen by the player
 *   niveau, xp, graines     progress (fixed at their start values until step 6)
 *   creeLe, majLe           server times of creation and last change (ms)
 */

/** Thrown when another player already holds the name. */
export class NameTakenError extends Error {
  constructor() {
    super('Ce nom est déjà gravé dans la légende. Choisis-en un autre.')
    this.name = 'NameTakenError'
    this.code = 'nom-pris'
  }
}

/** Thrown when the form's values cannot be saved; `message` is for the player. */
export class InvalidHenError extends Error {
  constructor(message) {
    super(message)
    this.name = 'InvalidHenError'
    this.code = 'poule-invalide'
  }
}

/** The tidied { nom, couleur } a player chose, or throws InvalidHenError. */
export function readChoice({ nom, couleur }) {
  const checked = checkName(nom)
  if (!checked.ok) throw new InvalidHenError(checked.error)
  if (!isPlumage(couleur)) throw new InvalidHenError('Choisis un plumage.')
  return { nom: checked.name, couleur }
}

/** A new hen with this choice, created at `now`. */
export const newHen = ({ nom, couleur }, now) => ({ nom, couleur, ...START, creeLe: now, majLe: now })

/** "1 graine", "0 graine", "12 graines". */
export const grainsLabel = (count) => `${count} graine${count > 1 ? 's' : ''}`

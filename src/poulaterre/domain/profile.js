import { MAX_LEVEL } from '../game/progress.js'
import { START, isPlumage } from '../config.js'
import { checkName } from './name.js'

/**
 * A player's hen, as stored at /joueurs/{uid}:
 *   nom, couleur            chosen by the player
 *   niveau, xp, graines     progress (level never goes down, XP never shrinks)
 *   aventure                quests, golden feathers and position, as a short JSON string (game/progress.js)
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

/** The longest saved adventure the database accepts (database.rules.json repeats it). */
export const ADVENTURE_MAX = 4000

/** Throws InvalidHenError when progress cannot be saved over `previous` (the rules refuse the same). */
export function checkProgress(previous, { niveau, xp, graines, aventure }) {
  const whole = (n) => Number.isInteger(n) && n >= 0 && n <= 1_000_000
  if (!whole(niveau) || niveau < 1 || niveau > MAX_LEVEL || niveau < previous.niveau) {
    throw new InvalidHenError('Niveau impossible.')
  }
  if (!whole(xp) || xp < previous.xp) throw new InvalidHenError('XP impossible.')
  if (!whole(graines)) throw new InvalidHenError('Graines impossibles.')
  if (typeof aventure !== 'string' || aventure.length > ADVENTURE_MAX) throw new InvalidHenError('Aventure trop longue.')
}

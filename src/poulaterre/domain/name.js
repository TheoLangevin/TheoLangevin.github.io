import { NAME_MAX, NAME_MIN } from '../config.js'

/**
 * Hen names: shown to every player, unique (case aside). The database rules
 * check the length and the characters a database key cannot hold; this module
 * is the stricter, friendlier check the form runs first.
 */

/** Letters (any alphabet), digits, spaces, apostrophes, hyphens, underscores; starts with a letter or a digit. */
const ALLOWED = /^[\p{L}\p{N}][\p{L}\p{N} '’_-]*$/u

/** The name as it will be saved: one form per accented letter, single spaces, no space at either end. */
export const tidyName = (raw) =>
  String(raw ?? '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim()

/** The key that makes a name unique in the database (/noms/{key}); the rules compute the same one. */
export const nameKey = (name) => tidyName(name).toLowerCase()

/** { ok: true, name } with the tidied name, or { ok: false, error } in words a player understands. */
export function checkName(raw) {
  const name = tidyName(raw)
  if (name.length < NAME_MIN) return { ok: false, error: `Trop court : au moins ${NAME_MIN} caractères.` }
  if (name.length > NAME_MAX) return { ok: false, error: `Trop long : ${NAME_MAX} caractères au plus.` }
  if (!ALLOWED.test(name)) {
    return /^[\p{L}\p{N}]/u.test(name)
      ? { ok: false, error: 'Lettres, chiffres, espaces, tirets et apostrophes seulement.' }
      : { ok: false, error: 'Le nom doit commencer par une lettre ou un chiffre.' }
  }
  return { ok: true, name }
}

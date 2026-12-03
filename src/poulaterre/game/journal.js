import { tilesOf } from '../world/tileMap.js'
import { ZONES } from '../world/zones.js'
import { DAILY_PEOPLE, FEATHER_COUNT, dailyOf, localDay, questProgress } from './progress.js'
import { ALMANAC, CHAPTERS, LETTERS, NOTES, PAGES, PEOPLE, QUESTS } from './quests.js'

/**
 * The hen's journal: what she has done and found so far, read from her saved
 * adventure. Pure data (no DOM): the HUD (world/hud.js) lays it out. Nothing
 * of the story is told before it happens: quests not reached yet only show as
 * a count, unread pages and notes stay hidden.
 */

/** The first quest of each chapter, in story order (keys of CHAPTERS). */
const CHAPTER_STARTS = Object.freeze([
  ['basse-cour', 'premier-grain'],
  ['champs', 'au-dela-du-portail'],
  ['silo-1', 'porte-du-silo'],
  ['ferme', 'sur-la-piste'],
  ['maison', 'lumiere-chez-le-fermier'],
])

const startOf = (questId) => QUESTS.findIndex((quest) => quest.id === questId)

/** Levers in every zone of the world (tiles L). */
const LEVER_COUNT = Object.values(ZONES).reduce((n, zone) => n + tilesOf(zone, 'L').length, 0)

/** Places a quest can send the hen to, by id. */
const PLACE_NAMES = Object.freeze({
  coeur: 'Le cœur du labyrinthe',
  sommet: 'Le sommet du Silo',
  nid: 'Le vieux chêne du Grand-Duc',
  cuisine: 'La cuisine du Fermier',
  livre: 'Le livre de recettes du Fermier',
})

/** Things to find: which list of the adventure, how many there are, where, and from which zone on they count. */
const FINDS = Object.freeze([
  { cle: 'plumes', nom: 'Plumes dorées', total: FEATHER_COUNT, ou: 'dans la Basse-cour', zone: null },
  { cle: 'pages', nom: 'Pages du grimoire', total: PAGES.length, ou: 'dans les Champs de Maïs', zone: 'champs' },
  { cle: 'notes', nom: 'Notes du Fermier', total: NOTES.length, ou: 'dans le Silo', zone: 'silo-1' },
  { cle: 'leviers', nom: 'Leviers', total: LEVER_COUNT, ou: 'dans le Silo', zone: 'silo-1' },
  { cle: 'almanach', nom: 'Pages de l’Almanach', total: ALMANAC.length, ou: 'dans la Ferme Abandonnée', zone: 'ferme' },
  { cle: 'lettres', nom: 'Lettres du Fermier', total: LETTERS.length, ou: 'dans sa maison', zone: 'maison' },
])

/** Every place of the world a hen can reach (tiles of zone.places). */
const PLACES = Object.values(ZONES).flatMap((zone) =>
  Object.entries(zone.places ?? {}).map(([char, id]) => ({ id, zone: zone.id, char })),
)

export { LEVER_COUNT }

/**
 * {
 *   titres: [titles earned, in order],
 *   chapitres: [{ numero, titre, quetes: [{ titre, etat, progres? }], inconnues }],
 *   grimoire: { lues: [texts], total, ou }, carnet, almanach, courrier: { … } (null before their zone),
 *   trouvailles: [{ nom, trouvees, total, ou }], lieux: [{ nom, atteint }],
 *   corvees: [{ qui, titre, etat, progres }] (today's chores of the people met),
 * }
 * `etat` of a quest or a chore: 'faite', 'a-prendre', 'en-cours' or 'a-rendre'.
 */
export function journalOf(adventure, level, today = localDay()) {
  const seen = (zone) => !zone || adventure.zonesVues.includes(zone) || adventure.zone === zone

  const chapitres = CHAPTER_STARTS.map(([key, first], i) => {
    const from = startOf(first)
    const to = i + 1 < CHAPTER_STARTS.length ? startOf(CHAPTER_STARTS[i + 1][1]) : QUESTS.length
    return { key, from, to }
  })
    .filter(({ from }) => adventure.quete >= from)
    .map(({ key, from, to }) => {
      const quetes = []
      for (let index = from; index < to && index <= adventure.quete; index++) {
        const quest = QUESTS[index]
        if (index < adventure.quete) quetes.push({ titre: quest.titre, etat: 'faite' })
        else {
          const { count, need } = questProgress(adventure, level)
          quetes.push({
            titre: quest.titre,
            etat: adventure.etat,
            progres: adventure.etat === 'en-cours' ? `${count}/${need} ${quest.objectif.texte}` : null,
          })
        }
      }
      return { ...CHAPTERS[key], quetes, inconnues: to - from - quetes.length }
    })

  const titres = QUESTS.slice(0, adventure.quete)
    .map((quest) => quest.recompense.titre)
    .filter(Boolean)

  const reading = (key, texts, ou, zone) =>
    adventure[key].length || seen(zone)
      ? { lues: texts.slice(0, Math.min(adventure[key].length, texts.length)), total: texts.length, ou }
      : null

  return {
    titres,
    chapitres,
    grimoire: reading('pages', PAGES, 'dans les Champs de Maïs', 'champs'),
    carnet: reading('notes', NOTES, 'dans le Silo', 'silo-1'),
    almanach: reading('almanach', ALMANAC, 'dans la Ferme Abandonnée', 'ferme'),
    courrier: reading('lettres', LETTERS, 'dans la maison du Fermier', 'maison'),
    trouvailles: FINDS.filter((f) => seen(f.zone) || adventure[f.cle].length).map((f) => ({
      nom: f.nom,
      trouvees: Math.min(adventure[f.cle].length, f.total),
      total: f.total,
      ou: f.ou,
    })),
    lieux: PLACES.filter((p) => seen(p.zone) || adventure.lieux.includes(p.id)).map((p) => ({
      nom: PLACE_NAMES[p.id] ?? p.id,
      atteint: adventure.lieux.includes(p.id),
    })),
    corvees: DAILY_PEOPLE.map((id) => [id, dailyOf(adventure, id, today)])
      .filter(([, daily]) => daily)
      .map(([id, { chore, etat, count, need }]) => ({
        qui: PEOPLE[id].nom,
        titre: chore.titre,
        etat,
        progres: etat === 'en-cours' ? `${count}/${need} ${chore.texte}` : null,
      })),
  }
}

/** The chapters a journal can list (keys of CHAPTERS), in order. */
export const JOURNAL_CHAPTERS = CHAPTER_STARTS.map(([key]) => key)

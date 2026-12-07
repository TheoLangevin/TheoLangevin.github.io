import { BOOSTS } from '../config/boosts.js'
import { BUILDINGS, FEATHER_BONUS } from '../config/coop.js'
import * as rules from './coop.js'
import { plotState } from './garden.js'

/**
 * The farm's « Prochain objectif »: the one thing worth doing now, in a
 * sentence, and the part of the farm that does it. Pure. `opens(part)` says
 * whether a part (garden, lab…) is shown to this player.
 */

/** A move is pushed once it makes the farm this many times faster. */
export const MOVE_WORTH = 1.5
/** Before the first move, its progress shows once this share of the first feather is laid. */
const FIRST_FEATHER_SHOWN = 0.25

const round1 = (x) => (x >= 10 ? Math.round(x) : Math.round(x * 10) / 10)

/** How many times faster the farm lays after moving with `gained` more feathers. */
export function moveSpeedup(coop, gained = rules.featherGain(coop)) {
  const per = FEATHER_BONUS * (1 + rules.henSum(coop, 'feathers'))
  return (1 + per * (coop.feathers + gained)) / (1 + per * coop.feathers)
}

/**
 * @returns {{ id: string, icon: string, title: string, detail: string, part?: string, ratio?: number }}
 */
export function nextGoal(coop, now, opens = () => true) {
  // A brand new farm: tap, then the first nest.
  if (coop.lifetime < 15)
    return { id: 'tap', icon: '👆', title: 'Touche la grosse poule pour pondre', detail: 'Avec 15 œufs, achète un autre nid : chaque nid pond tout seul, même quand tu n’es pas là.', ratio: coop.lifetime / 15 }

  // The move, when it pays.
  const gained = rules.featherGain(coop)
  const speed = moveSpeedup(coop, gained)
  if (gained >= 1 && speed >= MOVE_WORTH)
    return {
      id: 'move',
      icon: '🚚',
      title: `Déménage : +${gained} plume${gained > 1 ? 's' : ''} d’or, ta ferme ira ×${round1(speed)} plus vite`,
      detail: 'Tes bâtiments et améliorations repartent de zéro, mais les plumes restent pour toujours : tu rattrapes vite et tu vas bien plus loin.',
      part: 'prestige',
    }

  // Things ready to collect.
  if (opens('goals') && rules.calendarToday(coop, now)) return { id: 'calendar', icon: '📅', title: 'Ta récompense du jour t’attend', detail: 'Dans Objectifs → Commandes.', part: 'goals' }
  const order = (coop.orders?.list ?? []).findIndex((o, i) => !coop.orders.claimed.includes(i) && rules.orderProgress(coop, o).done >= o.goal)
  if (order >= 0 && opens('goals')) return { id: 'order', icon: '📦', title: 'Une commande est prête', detail: 'Livre-la pour sa récompense, dans Objectifs → Commandes.', part: 'goals' }

  // What exists but is easy to miss.
  const bag = BOOSTS.reduce((sum, b) => sum + (coop.boosts?.[b.id] ?? 0), 0)
  if (bag > 0 && !rules.runningBoosts(coop, now).length)
    return { id: 'boost', icon: '🎒', title: `Tu as ${bag} boost${bag > 1 ? 's' : ''} dans ton sac`, detail: 'Lance-en un juste sous la ferme : ta ponte ou ton toucher grimpe pendant quelques minutes.' }
  const hired = Object.keys(coop.managers ?? {}).length > 0
  const owned = BUILDINGS.filter((b) => rules.owned(coop, b.id) > 0)
  const cheapest = owned.map((b) => ({ b, cost: rules.managerCost(coop, b.id) })).sort((a, b) => a.cost - b.cost)[0]
  if (!hired && cheapest && coop.eggs >= cheapest.cost && rules.unlocked(coop, 'upgrades'))
    return { id: 'manager', icon: '👩‍💼', title: `Embauche une gérante pour tes ${cheapest.b.label.toLowerCase()}s`, detail: 'Elle achète toute seule ce bâtiment et ses améliorations, même quand tu ne regardes pas. Bouton « Gérante » sous le bâtiment.', part: 'build' }
  if (opens('garden')) {
    const plots = coop.garden?.plots ?? []
    const empty = !plots.some(Boolean)
    const withered = plots.filter((p) => p && plotState(p, now).stage === 'withered').length
    if (empty) return { id: 'garden', icon: '🌱', title: 'Plante ton potager', detail: 'Les plantes donnent des bonus à ta ferme, et deux voisines peuvent donner une graine rare.', part: 'garden' }
    if (withered) return { id: 'garden', icon: '🥀', title: 'Ton potager a fané', detail: 'Replante pour garder ses bonus.', part: 'garden' }
  }
  if (opens('lab') && coop.research && !coop.research.current)
    return { id: 'lab', icon: '🔬', title: 'Lance une recherche au Labo', detail: 'Ses bonus restent après chaque déménagement.', part: 'lab' }

  // The first move, before it is possible: how far.
  if (coop.moves === 0 && gained < 1) {
    const at = rules.nextFeatherAt(coop)
    if (coop.lifetime >= at * FIRST_FEATHER_SHOWN)
      return {
        id: 'first-feather',
        icon: '🪶',
        title: 'Ta première plume d’or approche',
        detail: 'À la première plume, tu pourras déménager : ta ferme repart de zéro mais pond plus vite pour toujours.',
        ratio: coop.lifetime / at,
      }
  }

  // Otherwise: the best buy.
  const best = rules.bestBuys(coop).best
  if (best) {
    const item = best.kind === 'building' ? BUILDINGS.find((b) => b.id === best.id) : rules.shopUpgrades(coop).find((u) => u.id === best.id)
    if (item)
      return {
        id: 'buy',
        icon: best.kind === 'building' ? item.icon : '⭐',
        title: `Meilleur achat : ${item.label}`,
        detail: best.kind === 'building' ? 'Le bâtiment qui rapporte le plus vite ce qu’il coûte.' : 'Une amélioration, la plus rentable en ce moment.',
        part: best.kind === 'building' ? 'build' : 'upgrades',
      }
  }
  return { id: 'tap', icon: '👆', title: 'Touche la poule et achète des bâtiments', detail: 'Plus tu as de bâtiments, plus ta ferme pond.' }
}

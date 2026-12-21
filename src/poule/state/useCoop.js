import * as defense from '../domain/defense/progress.js'
import * as park from '../domain/park/park.js'
import { create } from 'zustand'
import { BOSS_SECONDS, GOLDEN_EVERY, SET_SITUATIONS, SPECIAL_HENS, TROPHIES, isNightHour, RARE_EGG_CHANCE } from '../config/coop.js'
import * as rules from '../domain/coop.js'
import { GIFT_WISHES } from '../config/christmas.js'
import { COSMIC, FEAST, PLATINUM } from '../config/legend.js'
import { APEX_RAIN } from '../config/apotheosis.js'
import { EGG_DELAY, STAGES } from '../config/matrix.js'
import * as matrix from '../domain/matrix.js'
import { ARENA_REWARD as PARK_ARENA_REWARD, LADDER_REWARD as PARK_LADDER_REWARD } from '../config/park.js'
import { FOX } from '../config/farm.js'
import { COUNCIL_EVENTS, COUNCIL_POLL } from '../config/council.js'
import * as farm from '../domain/farm.js'
import * as garden from '../domain/garden.js'
import * as worlds from '../domain/worlds.js'
import * as summit from '../domain/summit.js'
import { RARITIES, TOWER_SECONDS } from '../config/summit.js'
import { createTapGuard } from '../domain/tapGuard.js'
import { GameError } from '../services/gameService.js'
import { tokens } from '../ui/format.js'
import { eggs as eggLabel } from '../ui/coop/format.js'
import { gameService, pushNotice, usePoule } from './usePoule.js'
import { accountSync, useAccount } from './useAccount.js'

/** How often the coop lays (ms), keeps itself (ms) and tells the account (ms). */
const TICK = 250
const KEEP = 5_000
const SYNC = 60_000

const night = () => isNightHour(new Date().getHours())

const runtime = { guard: createTapGuard(), service: null, timer: null, lastTick: 0, lastKeep: 0, lastSync: 0, preview: false, taps: [], lastManager: 0 }

/** The test page (/poule-test/) can simulate the Legend: nothing is saved while it runs. */
export const TEST_PAGE = typeof location !== 'undefined' && location.pathname.startsWith('/poule-test')

/** A legend's feast (config/legend.js): golden eggs come more often for everyone. */
const feastOn = () => useCoop.getState().feast?.until > Date.now()
/** L'Apothéose's Platinum Rain (config/apotheosis.js): production and golden eggs for everyone. */
const rainOn = () => useCoop.getState().rain?.until > Date.now()
/** La pilule's Creator mode (sandbox, nothing saved): its console's factors. */
const creatorFactor = (key) => useCoop.getState().creator?.[key] ?? 1
const nextGoldenAt = (coop, now) =>
  now + ((GOLDEN_EVERY.min + Math.random() * (GOLDEN_EVERY.max - GOLDEN_EVERY.min)) * 1000) / (rules.goldenSpeed(coop) * rules.boostFactor(coop, now, 'golden') * rules.councilFactor(useCoop.getState().council?.events, now, 'golden') * (feastOn() ? FEAST.golden : 1) * (rainOn() ? APEX_RAIN.golden : 1) * creatorFactor('golden'))

/** The Creator's sandbox farm, kept on this device only (never synced, never on a board). */
const SANDBOX_KEY = 'poule:creator-sandbox'
function saveSandbox(coop) {
  try {
    localStorage.setItem(SANDBOX_KEY, JSON.stringify(coop))
  } catch {
    // A full or blocked storage only loses the sandbox.
  }
}
function loadSandbox() {
  try {
    const raw = JSON.parse(localStorage.getItem(SANDBOX_KEY) ?? 'null')
    const coop = raw && rules.upgradeCoop(raw)
    return coop && rules.validCoop(coop) ? coop : null
  } catch {
    return null
  }
}

/**
 * UI state of the coop. The coop lives here while the tab is open (taps
 * are instant); the game service keeps it every few seconds and tells the
 * account now and then, or right after a purchase.
 */
export const useCoop = create((set, get) => {
  const fxBuy = () => usePoule.setState({ fx: { id: Date.now() + Math.random(), type: 'buy' } })

  /** Applies a change, then trophies/reveals; tells about what is new. */
  function apply(next, { sync = false } = {}) {
    const { coop, trophies, platinum, duos, secrets, research, challengeWon, challengeLost } = rules.refresh(rules.rollDay(next, Date.now()))
    set({ coop })
    if (research) pushNotice({ kind: 'achievement', title: `🔬 Recherche terminée : ${research.icon} ${research.label}`, detail: `Niveau ${coop.research.levels[research.id]}` })
    if (challengeWon) pushNotice({ kind: 'achievement', title: `🏅 Défi réussi : ${challengeWon.label}`, detail: `+${challengeWon.feathers} plumes d’or · +${Math.round(challengeWon.prod * 100)} % de production pour toujours` })
    if (challengeLost) pushNotice({ kind: 'break', title: `⏱️ Défi raté : ${challengeLost.label}`, detail: 'Le temps est écoulé. Retente-le au prochain déménagement !' })
    for (const secret of secrets ?? []) secretNotice(secret)
    for (const duo of duos ?? []) {
      pushNotice({ kind: 'achievement', title: `${duo.icon} Duo découvert : ${duo.label}`, detail: duo.detail })
    }
    for (const trophy of platinum) {
      pushNotice({ kind: 'achievement', title: `${trophy.icon} ${trophy.label}`, detail: 'Trophée de platine · +5 % de production' })
    }
    if (coop.legendAt && !coop.legendSeen && !get().legendShow) set({ legendShow: true })
    if (coop.apexAt && !coop.apexSeen && !get().apexShow && !get().legendShow) set({ apexShow: true })
    // La pilule rouge's end: the last stage decompiles the farm.
    if (matrix.stageOf(coop) >= STAGES.length && !get().decompileShow) set({ decompileShow: true })
    for (const trophy of trophies) {
      pushNotice({ kind: 'achievement', title: `${trophy.icon} ${trophy.label}`, detail: 'Trophée du poulailler · +2 % de production' })
    }
    if (sync || trophies.length || duos?.length || secrets?.length || research || challengeWon || challengeLost) keep(true)
    return coop
  }

  function keep(sync = false) {
    const { coop, stamp } = get()
    if (!runtime.service || !coop || runtime.preview) return
    runtime.lastKeep = Date.now()
    if (sync) runtime.lastSync = Date.now()
    try {
      if (!runtime.service.coopSave(coop, { stamp, sync })) reopen()
    } catch (error) {
      console.error(error)
    }
  }

  /** The Christmas finale's coop rewards (the reindeer hen, the village), once. */
  function xmas() {
    const coop = get().coop
    if (!coop || !runtime.service) return
    const next = rules.claimXmas(coop, runtime.service.advent().advent.finale)
    if (!next) return
    apply(next, { sync: true })
    pushNotice({ kind: 'achievement', title: '🦌 La Poule-Renne rejoint ta ferme !', detail: 'Et le décor Village de Noël est installé' })
  }

  function reopen() {
    if (runtime.preview) {
      runtime.preview = false
      if (get().creator) saveSandbox(get().coop)
      set({ simulating: false, feast: null, legends: { list: [], loading: false }, legendShow: false, apexShow: false, rain: null, apexList: [], creator: null, pillShow: false, decompileShow: false, wakeShow: false })
    }
    const opened = runtime.service.coopOpen()
    set({ coop: opened.coop, stamp: opened.stamp, away: opened.away })
    if (opened.welcome && !runtime.welcomed) {
      runtime.welcomed = true
      pushNotice({ kind: 'achievement', title: '🎁 Bienvenue dans ta ferme !', detail: 'Un premier nid t’est offert : il pond déjà tout seul. Touche la grosse poule pour pondre plus vite.' })
    }
    if (opened.grain > 0) pushNotice({ kind: 'level', title: `🌾 +${opened.grain} grains`, detail: 'Gagnés sur la route : nourris tes poules à la mangeoire' })
    if (opened.boost > 0) pushNotice({ kind: 'level', title: `🔥 Frénésie de la route : ${opened.boost} s`, detail: 'Gagnée en traversant à ×3 ou plus' })
    if (opened.away || opened.boost > 0 || opened.grain > 0 || opened.welcome) keep(true)
    xmas()
    if (opened.coop.legendAt && !opened.coop.legendSeen) set({ legendShow: true })
    else if (opened.coop.apexAt && !opened.coop.apexSeen) set({ apexShow: true })
  }

  function loop() {
    const now = Date.now()
    const { coop, golden } = get()
    if (!coop) return
    const seconds = Math.min(5, (now - runtime.lastTick) / 1000)
    runtime.lastTick = now
    const council = get().council?.events
    let next = rules.tick(coop, seconds, now, rules.councilFactor(council, now, 'prod') * (rainOn() ? APEX_RAIN.prod : 1) * creatorFactor('prod'))
    const patch = {}
    // The garden: hybrids may sprout (checked every 10 s, minute by minute).
    if (next.garden && now - (next.garden.step || 0) >= 60_000) {
      const grown = garden.gardenStep(next, now, Math.random)
      next = grown.coop
      for (const p of grown.found) pushNotice({ kind: 'achievement', title: `🌱 Nouvelle graine : ${p.icon} ${p.label}`, detail: `${p.detail} · tu peux la planter (Ferme → Potager)` })
    }
    // The Legends' Council: everyone checks its events now and then.
    if (now - (get().council?.loaded || now) > COUNCIL_POLL) {
      set({ council: { ...get().council, loaded: now } })
      get().loadCouncil()
    }
    // Managers buy once a second.
    if (now - runtime.lastManager > 1000 && coop.managers && Object.keys(coop.managers).length) {
      runtime.lastManager = now
      const bought = rules.managersBuy(next)
      if (bought.bought) next = bought.coop
    }
    // City automata buy in the worlds once every 2 s.
    if (now - (runtime.lastAutomata ?? 0) > 2000 && worlds.automataOn(next)) {
      runtime.lastAutomata = now
      const bought = worlds.automataBuy(next)
      if (bought.bought) next = bought.coop
    }
    // The tap verdict shown relaxes on its own once the player pauses.
    const rested = runtime.guard.tiredness(now)
    if (get().tapShare !== rested && (get().tapShare > 0 || now - (runtime.lastRefused ?? 0) > 1500)) patch.tapShare = rested
    if (golden && now > golden.until) patch.golden = null
    // The night fox: it prowls, then gets in unless the farm's guard scares it.
    const fox = get().fox
    if (fox && now > fox.until) {
      patch.fox = null
      if (Math.random() < farm.foxGuard(next)) {
        pushNotice({ kind: 'achievement', title: '🦊 Le renard a fait demi-tour', detail: 'Tes clôtures et lanternes l’ont fait fuir' })
      } else {
        const raid = rules.foxRaid(next)
        next = raid.coop
        if (raid.stolen > 0) pushNotice({ kind: 'break', title: `🦊 Le renard a volé ${eggLabel(raid.stolen)} œufs`, detail: 'Clôtures, lanternes et épouvantail le font fuir (🛠️ Aménager)' })
      }
    }
    if (!fox && now >= (get().foxAt ?? Infinity) && !runtime.preview) {
      if (night() && next.lifetime > 1e5) patch.fox = { x: 8 + Math.random() * 70, y: 35 + Math.random() * 35, until: now + FOX.stays * 1000, id: now }
      patch.foxAt = nextFoxAt(now)
    }
    if (!golden && rules.unlocked(next, 'golden') && now >= get().goldenAt) {
      patch.golden = { x: 10 + Math.random() * 75, y: 15 + Math.random() * 55, until: now + rules.goldenStays(next) * 1000, id: now }
      patch.goldenAt = nextGoldenAt(next, now + rules.goldenStays(next) * 1000)
    }
    set(patch)
    next = apply(next)
    const fight = get().fight
    if (fight && !fight.over && now >= fight.endsAt) get().endFight()
    if (now - runtime.lastSync > SYNC) keep(true)
    else if (now - runtime.lastKeep > KEEP) keep(false)
  }

  const secretNotice = (secret) =>
    pushNotice({ kind: 'achievement', title: `🤫 Succès secret : ${secret.icon} ${secret.label}`, detail: `${secret.detail} · un boost dans ton sac 🎒` })

  /** Unlocks a secret found by the store (taps, wheels…). */
  const findSecret = (id) => {
    if (!get().coop) return
    const result = rules.unlockSecret(get().coop, id)
    if (!result) return
    apply(result.coop, { sync: true })
    secretNotice(result.secret)
  }

  const nextFoxAt = (now) => now + (FOX.every.min + Math.random() * (FOX.every.max - FOX.every.min)) * 1000

  const hatchedNotice = (result, from) => {
    const hen = result.hen
    if (result.twin) pushNotice({ kind: 'achievement', title: `🐥 Couvée jumelle : ${result.twin.icon} ${result.twin.label} aussi !`, detail: 'Deux poules dans le même œuf' })
    pushNotice({
      kind: 'achievement',
      title: `${hen.icon} ${hen.label}${result.fresh ? ' rejoint le poulailler !' : result.eggs ? ' (déjà au max)' : ` passe niveau ${result.level}`}`,
      detail: result.eggs ? `${from} · +${eggLabel(result.eggs)} œufs` : `${from} · ${hen.detail}`,
    })
  }

  return {
    coop: null,
    stamp: 0,
    away: null,
    golden: null,
    goldenAt: Infinity,
    fox: null,
    foxAt: Infinity,
    frenzyFlash: 0,

    /** Opens the coop when its tab shows; returns a function closing it. */
    async open() {
      runtime.service = await gameService()
      reopen()
      get().loadGifts()
      get().loadLegends()
      get().joinPantheon()
      get().loadApex()
      get().joinFirmament()
      get().loadContest()
      get().loadCouncil()
      const now = Date.now()
      runtime.lastTick = now
      runtime.lastKeep = now
      runtime.lastSync = now
      set({ goldenAt: nextGoldenAt(get().coop, now), foxAt: get().foxAt === Infinity ? nextFoxAt(now) : get().foxAt })
      clearInterval(runtime.timer)
      runtime.timer = setInterval(loop, TICK)
      const hide = () => document.visibilityState === 'hidden' && keep(true)
      const show = () => document.visibilityState === 'visible' && reopen()
      document.addEventListener('visibilitychange', hide)
      document.addEventListener('visibilitychange', show)
      return () => {
        clearInterval(runtime.timer)
        document.removeEventListener('visibilitychange', hide)
        document.removeEventListener('visibilitychange', show)
        keep(true)
      }
    },

    dismissAway() {
      set({ away: null })
    },

    /** Taps on the big hen; returns the eggs laid (for the floating number). */
    /** One tap of a person on the big hen (the screen ignores taps made by scripts). */
    tap() {
      const { coop } = get()
      if (!coop) return { laid: 0, lucky: false }
      const now = Date.now()
      const share = runtime.guard.accept(now)
      if (share !== get().tapShare) set({ tapShare: share })
      if (share <= 0) runtime.lastRefused = now
      if (share <= 0) return { laid: 0, lucky: false }
      const fight = get().fight
      if (fight && !fight.over) {
        const tower = fight.place === 'tower'
        const hit = (tower ? rules.towerDamage(coop) : rules.bossTapDamage(coop)) * share
        set({ fight: { ...fight, damage: fight.damage + hit } })
        // In the tower, the taps go on to the next floors until the time is up.
        if (!tower && fight.damage + hit >= fight.hp) get().endFight()
        return { laid: hit, lucky: false, boss: true }
      }
      const count = 1
      if (coop.world !== 'farm') {
        const next = worlds.tapWorld(coop, coop.world, count, share)
        set({ coop: next })
        return { laid: worlds.worldTapValue(coop, coop.world) * count * share, lucky: false }
      }
      runtime.taps = [...runtime.taps.filter((t) => now - t < 10_000), now].slice(-120)
      if (runtime.taps.length >= 100 && !coop.secrets?.includes('tap-storm')) setTimeout(() => findSecret('tap-storm'))
      const clock = new Date(now)
      if (clock.getHours() === 12 && clock.getMinutes() === 12 && !coop.secrets?.includes('twelve')) setTimeout(() => findSecret('twelve'))
      const rolls = Array.from({ length: count }, Math.random)
      const tapShare = share * rules.councilFactor(get().council?.events, now, 'tap')
      let next = rules.tap(coop, count, now, rolls, tapShare)
      const laid = rules.tapEarned(coop, count, now, rolls, tapShare)
      if (rules.unlocked(next, 'hens') && Math.random() < RARE_EGG_CHANCE * count * share) {
        const hen = rules.drawHen(Math.random(), Math.random())
        const result = rules.receiveHen(next, hen)
        next = result.coop
        hatchedNotice({ ...result, hen }, 'Œuf rare')
      }
      apply(next)
      return { laid, lucky: laid > rules.tapValue(coop, now) * count * share * 2 }
    },

    portalFx: null,
    tapShare: 1,

    selectWorld(id) {
      const { coop } = get()
      if (id !== 'farm' && !worlds.isOpen(coop, id)) return
      apply({ ...coop, world: id })
    },

    openPortal(id) {
      const next = worlds.openPortal(get().coop, id)
      if (!next) return
      usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: 20 } })
      set({ portalFx: { id, at: Date.now() } })
      apply({ ...next, world: id }, { sync: true })
      setTimeout(() => set({ portalFx: null }), 2600)
    },

    buyWorldBuilding(bid) {
      const { coop, buyMode } = get()
      const next = worlds.buyWorldBuildings(coop, coop.world, bid, buyMode)
      if (next === coop) return
      fxBuy()
      apply(next, { sync: true })
    },

    /** Pole: breaks the ice (it pays double). */
    breakIce() {
      const result = worlds.breakIce(get().coop)
      if (!result) return 0
      fxBuy()
      apply(result.coop, { sync: true })
      return result.gained
    },

    /** Desert: digs the vein of the moment. */
    digVein() {
      const result = worlds.digVein(get().coop, Date.now())
      if (!result) return 0
      fxBuy()
      apply(result.coop, { sync: true })
      pushNotice({ kind: 'level', title: `⛏️ Filon creusé : +${eggLabel(result.gained)} 🪙`, detail: 'Le prochain apparaît dans 4 h au plus' })
      return result.gained
    },

    toggleAutomata() {
      apply(worlds.toggleAutomata(get().coop), { sync: true })
    },

    buyStar(cid) {
      const next = worlds.buyStar(get().coop, cid)
      if (!next) return
      fxBuy()
      apply(next, { sync: true })
    },

    /** A world's counter: buys an offer for the farm. */
    buyOffer(world, offerId) {
      const result = worlds.buyOffer(get().coop, world, offerId, Date.now())
      if (!result) return
      fxBuy()
      apply(result.coop, { sync: true })
      if (result.relic) pushNotice({ kind: 'achievement', title: `🔮 Relique : ${result.relic.icon} ${result.relic.label}`, detail: 'À porter au Labo' })
    },

    /** Claims a world's milestone. */
    claimWorldStep(world, index) {
      const next = worlds.claimStep(get().coop, world, index)
      if (!next) return
      fxBuy()
      apply(next, { sync: true })
    },

    /** « Défends la ferme »: records a finished game; returns what it earned. */
    finishDefense(result) {
      const { coop } = get()
      if (!coop) return null
      const { coop: next, gains } = defense.finishGame(coop, result, Date.now())
      apply(next, { sync: true })
      return gains
    },

    wearDefenseSkin(towerId, index) {
      const next = defense.wearSkin(get().coop, towerId, index)
      if (next) apply(next, { sync: true })
    },

    buyDefenseTech(id) {
      const next = defense.buyTech(get().coop, id)
      if (!next) return
      fxBuy()
      apply(next, { sync: true })
    },

    /**
     * The Poule Park: `parkDo(name, ...args)` runs park.<name>(coop, ...args, now)
     * for the plain actions (those returning the next coop).
     */
    parkDo(name, ...args) {
      const plain = [
        'startHatch',
        'skipHatch',
        'feed',
        'buyIncubator',
        'release',
        'collect',
        'buildPlot',
        'upgradePlot',
        'placeCreature',
        'removeCreature',
        'buildKiosk',
        'buyDecor',
        'removeDecor',
        'buyResearch',
        'choosePick',
        'breed',
      ]
      const { coop } = get()
      if (!coop || !plain.includes(name)) return false
      const next = park[name](coop, ...args, Date.now())
      if (!next) return false
      apply(next, { sync: true })
      return true
    },
    /** Brings or drops a park event when due (called while the park is open). */
    parkTick() {
      const { coop } = get()
      const next = coop && park.tickEvents(coop, Date.now())
      if (next) apply(next, { sync: true })
    },
    parkAnswer(index) {
      const { coop } = get()
      const out = coop && park.answerEvent(coop, index, Date.now())
      if (!out) return null
      apply(out.coop, { sync: true })
      return out.outcome
    },
    parkTeam(ids) {
      const { coop } = get()
      if (!coop) return
      apply(park.setTeam(coop, ids), { sync: true })
    },
    parkDig() {
      const { coop } = get()
      const out = coop && park.dig(coop, Date.now())
      if (!out) return null
      apply(out.coop, { sync: true })
      return out.found
    },
    parkHatch(index) {
      const { coop } = get()
      const out = coop && park.collectHatch(coop, index, Date.now())
      if (!out) return null
      apply(out.coop, { sync: true })
      return out.creature
    },
    /** After a fight: rewards, the ladder's progress or the arena's points. */
    parkFought({ kind, won, trainer = null, delta = 0, week = '', day = '' }) {
      const { coop } = get()
      if (!coop) return null
      let next = coop
      let gain = null
      const p = park.parkOf(coop)
      if (kind === 'ladder' && won && trainer > p.ladder) {
        const out = park.reward(next, { ...PARK_LADDER_REWARD, ladder: trainer })
        next = out.coop
        gain = { ...PARK_LADDER_REWARD, species: out.species }
      }
      if (kind === 'arena') {
        const result = park.arenaResult(next, { won, delta, week, day })
        next = result.coop
        if (result.promoted) gain = { league: result.promoted }
        if (won) {
          const out = park.reward(next, PARK_ARENA_REWARD)
          next = out.coop
          gain = { ...gain, ...PARK_ARENA_REWARD, species: out.species }
        }
      }
      apply(next, { sync: true })
      return gain
    },

    buyMode: 1,
    setBuyMode(mode) {
      set({ buyMode: mode })
    },

    buyBuilding(id) {
      const { coop, buyMode } = get()
      const next = rules.buyBuildings(coop, id, buyMode)
      if (next === coop) return
      fxBuy()
      apply(next, { sync: true })
    },

    buyUpgrade(id) {
      const { coop } = get()
      const next = rules.buyUpgrade(coop, id)
      if (next === coop) return
      fxBuy()
      apply(next, { sync: true })
    },

    hatch() {
      const result = rules.hatch(get().coop, Math.random(), Math.random(), { night: night(), rollNight: Math.random() })
      if (!result) return
      fxBuy()
      apply(result.coop, { sync: true })
      hatchedNotice(result, result.ticket ? 'Ticket de couveuse' : 'Couveuse')
      return result
    },

    toggleHen(id) {
      const { coop } = get()
      apply(coop.equipped.includes(id) ? rules.unequipHen(coop, id) : rules.equipHen(coop, id), { sync: true })
    },

    buySkin(id) {
      const { coop } = get()
      const next = rules.buySkin(coop, id)
      if (next === coop) return
      fxBuy()
      apply(rules.wearSkin(next, id), { sync: true })
    },

    wearSkin(id) {
      apply(rules.wearSkin(get().coop, id), { sync: true })
    },

    /** A tap on the fox chases it away; it drops what it carried. */
    chaseFox() {
      if (!get().fox) return
      const result = rules.foxChased(get().coop)
      set({ fox: null })
      apply(result.coop, { sync: true })
      pushNotice({ kind: 'achievement', title: '🦊 Ouste ! Le renard détale', detail: `Il a laissé tomber ${eggLabel(result.found)} œufs` })
    },

    /* ---------- Lab: research, relics, challenges ---------- */

    startResearch(id) {
      const next = rules.startResearch(get().coop, id, Date.now())
      if (next) apply(next, { sync: true })
    },
    rushResearch() {
      const next = rules.rushResearch(get().coop, Date.now())
      if (next) apply(next, { sync: true })
    },
    toggleRelic(id) {
      apply(rules.toggleRelic(get().coop, id), { sync: true })
    },
    quitChallenge() {
      apply(rules.quitChallenge(get().coop), { sync: true })
    },

    /* ---------- Garden and exchange (domain/garden.js) ---------- */

    plantSeed(index, id) {
      const coop = get().coop
      const next = garden.plant(coop.garden ? coop : { ...coop, garden: { ...garden.freshGarden(), step: Date.now() } }, index, id, Date.now(), rules.production(coop))
      if (next) apply(next, { sync: true })
      return Boolean(next)
    },
    pickPlot(index) {
      const coop = get().coop
      const result = garden.pick(coop, index, Date.now(), rules.production(coop))
      if (result) apply(result.coop, { sync: true })
      return result?.eggs ?? 0
    },
    buyStock(id, qty) {
      const coop = get().coop
      const next = garden.buyStock(coop, id, qty, Date.now(), rules.production(coop))
      if (next) apply(next, { sync: true })
    },
    sellStock(id, qty) {
      const coop = get().coop
      const result = garden.sellStock(coop, id, qty, Date.now(), rules.production(coop))
      if (result) apply(result.coop, { sync: true })
    },

    /* ---------- Boosts and managers ---------- */

    /** Uses a boost from the bag. */
    useBoost(id) {
      const result = rules.useBoost(get().coop, id, Date.now())
      if (!result) return false
      apply(result.coop, { sync: true })
      if (rules.boostFactor(result.coop, Date.now(), 'golden') > 1) set({ goldenAt: Math.min(get().goldenAt, Date.now() + 8000) })
      return true
    },

    hireManager(id) {
      const next = rules.hireManager(get().coop, id)
      if (!next) return false
      apply(next, { sync: true })
      return true
    },

    toggleManager(id) {
      apply(rules.toggleManager(get().coop, id), { sync: true })
    },

    /** A secret found outside the farm's state (the road's wheel). */
    findSecret: (id) => findSecret(id),

    /** Spins the farm's wheel (once a day); returns { prize, eggs, hatched, deco } or null. */
    spinCoopWheel() {
      const coop = get().coop
      if (!coop) return null
      const result = rules.spinCoopWheel(coop, Date.now(), Math.random)
      if (!result) return null
      apply(result.coop, { sync: true })
      if (result.prize.jackpot) setTimeout(() => findSecret('jackpot'), 4800)
      return result
    },

    /** Takes a farm prize of the wheel of the day; returns the eggs given. */
    takeWheelPrize(prize) {
      const coop = get().coop
      if (!coop || !prize?.coop) return 0
      const result = rules.wheelPrize(coop, prize, Date.now())
      apply(result.coop, { sync: true })
      return result.eggs
    },

    /* ---------- The Legends' Council ---------- */

    council: { events: [], loaded: 0, stats: null },

    /** The council's events (everyone checks them), their gifts, and this farm's blessings. */
    async loadCouncil() {
      const sync = accountSync()
      if (!sync?.councilEvents || runtime.preview) return
      try {
        const now = Date.now()
        const [events, blessings] = await Promise.all([sync.councilEvents(now), sync.blessings()])
        const seen = new Set((get().council.events ?? []).map((e) => e.id))
        set({ council: { ...get().council, events, loaded: now } })
        for (const e of events) {
          if (now < e.until && !seen.has(e.id)) {
            const kind = rules.councilKind(e)
            if (kind) pushNotice({ kind: 'achievement', title: `👑 ${e.pseudo} lance : ${kind.icon} ${kind.label}`, detail: kind.detail })
          }
          const gift = get().coop && rules.takeCouncilGift(get().coop, e, now)
          if (gift) apply(gift.coop, { sync: true })
        }
        for (const b of blessings) {
          const next = get().coop && rules.takeBlessing(get().coop, b)
          if (next) {
            apply(next, { sync: true })
            pushNotice({ kind: 'achievement', title: `✨ La légende ${b.by} a béni ta ferme !`, detail: 'Un boost Ponte ×10 dans ton sac 🎒' })
          }
        }
      } catch (error) {
        console.warn('[poule] council:', error)
      }
    },

    /** The council's view of the world: the biggest farms, the latest feats, the contest. */
    async loadCouncilStats() {
      const sync = accountSync()
      if (!sync?.leaderboard) return
      try {
        const [farms, feed] = await Promise.all([sync.leaderboard('coopEggs', 50), sync.feed?.(15) ?? []])
        set({ council: { ...get().council, stats: { farms, feed, at: Date.now() } } })
      } catch (error) {
        console.warn('[poule] council stats:', error)
      }
    },

    /** A legend sets off an event for every farm (once a day). */
    async councilEvent(kindId) {
      const sync = accountSync()
      const kind = COUNCIL_EVENTS.find((k) => k.id === kindId)
      if (!sync?.createCouncilEvent || !kind || !get().coop?.legendAt) return false
      try {
        await sync.createCouncilEvent(rules.dayOf(Date.now()), { kind: kind.id, pseudo: sync.pseudo ?? 'Légende', until: Date.now() + kind.minutes * 60_000 })
        await get().loadCouncil()
        return true
      } catch (error) {
        console.error(error)
        pushNotice({ kind: 'break', title: 'Déjà fait aujourd’hui', detail: 'Une légende lance un événement par jour' })
        return false
      }
    },

    /** A legend blesses one player's farm (once a day). */
    async bless(uid, pseudo) {
      const sync = accountSync()
      if (!sync?.bless || !get().coop?.legendAt) return false
      try {
        await sync.bless(rules.dayOf(Date.now()), uid, pseudo, sync.pseudo ?? 'Légende')
        pushNotice({ kind: 'achievement', title: `✨ Tu as béni la ferme de ${pseudo}`, detail: 'Un boost Ponte ×10 l’attend' })
        return true
      } catch (error) {
        console.error(error)
        pushNotice({ kind: 'break', title: 'Déjà béni aujourd’hui', detail: 'Une bénédiction par jour' })
        return false
      }
    },

    /* ---------- The farm contest ---------- */

    contest: null,

    /** This week's best farms, and the cup of last week's contest when the player made the top 3. */
    async loadContest() {
      const sync = accountSync()
      if (!sync?.contestTop || runtime.preview) return
      const now = Date.now()
      const week = rules.weekOf(now)
      const last = rules.weekOf(now - 7 * 86400000)
      try {
        const [top, before] = await Promise.all([sync.contestTop(week, 10), sync.contestTop(last, 3)])
        set({ contest: { week, top, last: before } })
        const rank = before.findIndex((f) => f.uid === sync.uid) + 1
        const coop = get().coop
        if (rank >= 1 && coop) {
          const next = farm.claimContest(coop, last, rank)
          if (next) {
            apply(next, { sync: true })
            pushNotice({ kind: 'achievement', title: `${['🥇', '🥈', '🥉'][rank - 1]} Ta ferme est n°${rank} du concours !`, detail: 'Ta coupe t’attend dans la remise (🛠️ Aménager → Décorer)' })
          }
        }
      } catch (error) {
        console.warn('[poule] contest:', error)
      }
    },

    /** A heart for a farm visited (once a week per farm). Returns its votes, or null. */
    async voteFarm(owner, pseudo) {
      const sync = accountSync()
      if (!sync?.voteFarm) return null
      try {
        const votes = await sync.voteFarm(rules.weekOf(Date.now()), owner, pseudo)
        get().loadContest()
        return votes
      } catch (error) {
        console.error(error)
        pushNotice({ kind: 'break', title: 'Vote impossible', detail: 'Connecte-toi avec un pseudo pour voter' })
        return null
      }
    },

    farmVotes(owner) {
      const sync = accountSync()
      return sync?.farmVotes ? sync.farmVotes(rules.weekOf(Date.now()), owner) : Promise.resolve({ votes: 0, voted: false })
    },

    /** Makes the land bigger (feathers). */
    growFarm() {
      const next = rules.growFarm(get().coop)
      if (!next) return false
      apply(next, { sync: true })
      return true
    },

    catchGolden() {
      const { coop, golden } = get()
      if (!golden) return
      const now = Date.now()
      const result = rules.caughtGolden(coop, now, Math.random(), Math.random(), Math.random(), { night: night() })
      set({ golden: null, frenzyFlash: result.reward === 'frenzy' ? now : get().frenzyFlash })
      usePoule.setState({ fx: { id: now, type: 'win', multiplier: 5 } })
      apply(result.coop, { sync: true })
      if (result.reward === 'frenzy') pushNotice({ kind: 'level', title: '🌟 Frénésie !', detail: `Production ×7 pendant ${rules.frenzySeconds(coop)} s` })
      else if (result.reward === 'rain') pushNotice({ kind: 'level', title: '🌟 Pluie d’œufs !', detail: `+${eggLabel(result.eggs)} œufs` })
      else hatchedNotice(result, 'Œuf doré')
    },

    sell() {
      if (runtime.preview) return pushNotice({ kind: 'break', title: '🧪 Simulation', detail: 'Rien n’est enregistré pendant la simulation' })
      const { coop, stamp } = get()
      try {
        const result = runtime.service.coopSell(coop, { stamp })
        set({ coop: result.coop })
        runtime.lastKeep = Date.now()
        runtime.lastSync = Date.now()
        usePoule.getState().reload()
        usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: 2 } })
        pushNotice({ kind: 'level', title: `+${tokens(result.cents)} jetons`, detail: 'Vendu au marché aux œufs' })
      } catch (error) {
        if (!(error instanceof GameError)) console.error(error)
        pushNotice({ kind: 'break', title: error.message, detail: null })
        if (error.code === 'coop-stale') reopen()
      }
    },

    feed() {
      const next = rules.feed(get().coop, Date.now())
      if (!next) return
      usePoule.setState({ fx: { id: Date.now(), type: 'buy' } })
      apply(next, { sync: true })
    },

    cook() {
      if (runtime.preview) return pushNotice({ kind: 'break', title: '🧪 Simulation', detail: 'Rien n’est enregistré pendant la simulation' })
      const { coop, stamp } = get()
      try {
        const result = runtime.service.coopCook(coop, { stamp })
        set({ coop: result.coop })
        runtime.lastKeep = Date.now()
        usePoule.getState().reload()
        usePoule.setState({ fx: { id: Date.now(), type: 'buy' } })
        pushNotice({ kind: 'level', title: `🍳 Omelette prête (${result.omelettes})`, detail: 'Ta prochaine partie sur la route rapportera +50 % d’XP' })
      } catch (error) {
        if (!(error instanceof GameError)) console.error(error)
        pushNotice({ kind: 'break', title: error.message, detail: null })
        if (error.code === 'coop-stale') reopen()
      }
    },

    claimOrder(index) {
      const result = rules.claimOrder(get().coop, index, Date.now())
      if (!result) return
      usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: 3 } })
      apply(result.coop, { sync: true })
      pushNotice({
        kind: 'level',
        title: `📦 Commande livrée : +${eggLabel(result.eggs)} œufs`,
        detail: result.ticket ? 'Les 3 commandes du jour : +1 ticket de couveuse' : 'Commande du fermier',
      })
      if (result.hen) {
        pushNotice({ kind: 'achievement', title: `${result.hen.icon} ${result.hen.label}`, detail: `Cadeau de l’événement · niveau ${get().coop.hens[result.hen.id]}` })
      }
    },

    claimCalendar() {
      const result = rules.claimCalendar(get().coop, Date.now())
      if (!result) return
      usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: result.day === 7 ? 10 : 2 } })
      apply(result.coop, { sync: true })
      pushNotice({
        kind: 'level',
        title: `📅 Jour ${result.day} : +${eggLabel(result.eggs)} œufs`,
        detail: result.tickets ? `+${result.tickets} ticket${result.tickets > 1 ? 's' : ''} de couveuse` : 'Reviens demain pour la suite',
      })
    },

    claimFamily(index, familyEggs) {
      const result = rules.claimFamily(get().coop, index, familyEggs)
      if (!result) return
      fxBuy()
      apply(result.coop, { sync: true })
      pushNotice({ kind: 'level', title: `👨‍👩‍👧 Objectif de famille`, detail: `+${result.tickets} ticket${result.tickets > 1 ? 's' : ''} de couveuse` })
    },

    fight: null,

    startFight(place) {
      const { coop } = get()
      const today = rules.bossToday(coop, place, Date.now())
      if (today.left <= 0 || get().fight) return
      set({ fight: { place, hp: today.hp, level: today.level, damage: 0, endsAt: Date.now() + BOSS_SECONDS * 1000, over: false } })
    },

    /** Le Sommet: a fight in the infinite tower, from this week's floor. */
    startTower() {
      const { coop } = get()
      const today = summit.towerToday(coop, Date.now())
      if (today.left <= 0 || get().fight) return
      set({ fight: { place: 'tower', floor: today.floor, hp: today.hp, level: today.floor, damage: 0, endsAt: Date.now() + TOWER_SECONDS * 1000, over: false } })
    },

    endFight() {
      const fight = get().fight
      if (!fight || fight.over) return
      if (fight.place === 'tower') {
        const result = rules.finishTowerFight(get().coop, fight.damage, Date.now())
        set({ fight: { ...fight, over: true, result } })
        if (!result) return
        apply(result.coop, { sync: true })
        usePoule.setState({ fx: { id: Date.now(), type: result.won ? 'win' : 'crash', multiplier: 5 } })
        for (const item of result.items)
          pushNotice({ kind: 'achievement', title: `${item.r >= 3 ? '🌟' : '🎁'} ${summit.itemName(item)}`, detail: 'Trouvé dans la Tour · à équiper au Sommet' })
        return
      }
      const result = rules.finishBoss(get().coop, fight.place, fight.damage, Date.now())
      set({ fight: { ...fight, over: true, result } })
      if (!result) return
      apply(result.coop, { sync: true })
      usePoule.setState({ fx: { id: Date.now(), type: result.won ? 'win' : 'crash', multiplier: 5 } })
      if (result.trophy) pushNotice({ kind: 'achievement', title: `${result.trophy.icon} ${result.trophy.label}`, detail: 'Une déco rien qu’à toi, dans la remise de ta ferme (🛠️ Décor)' })
      if (result.relic) pushNotice({ kind: 'achievement', title: `🔮 Relique : ${result.relic.icon} ${result.relic.label}`, detail: 'Laissée par le boss · à porter au Labo' })
    },

    closeFight() {
      set({ fight: null })
    },

    sendExpedition(hen, place, kind) {
      const next = rules.sendExpedition(get().coop, hen, place, kind, Date.now())
      if (!next) return
      fxBuy()
      apply(next, { sync: true })
    },

    claimExpedition(hen) {
      const result = rules.claimExpedition(get().coop, hen, Date.now())
      if (!result) return
      usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: 3 } })
      apply(result.coop, { sync: true })
      const e = result.expedition
      const extras = [e.tickets && `🎟️ ${e.tickets}`, e.fragments && `🧩 ${e.fragments}`].filter(Boolean).join(' · ')
      pushNotice({ kind: 'level', title: '🧭 Expédition de retour', detail: `+${eggLabel(e.amount)}${extras ? ` · ${extras}` : ''}` })
      if (result.relic) {
        const level = result.coop.relics.owned[result.relic.id]
        pushNotice({ kind: 'achievement', title: `🏺 Relique trouvée : ${result.relic.icon} ${result.relic.label}`, detail: level > 1 ? `Niveau ${level} !` : 'Nouvelle relique (Plus → Labo)' })
      }
    },

    hatchFragments() {
      const result = rules.hatchFragments(get().coop, Math.random(), Math.random())
      if (!result) return
      usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: 8 } })
      apply(result.coop, { sync: true })
      hatchedNotice(result, 'Œuf de fragments')
    },

    fuse(id) {
      const next = rules.fuseHen(get().coop, id)
      if (!next) return
      usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: 10 } })
      apply(next, { sync: true })
      pushNotice({ kind: 'achievement', title: '🌟 Poule étoilée !', detail: 'Son bonus monte à ×2,5' })
    },

    social: { trades: [], loading: false, error: null },

    claimXmas: () => xmas(),

    /* ---------- The Legend (config/legend.js) ---------- */
    legendShow: false,
    feast: null,
    legends: { list: [], loading: false },

    simulating: false,

    /** Test page only: makes the coop a Legend in memory (finale, panel, feast, Pantheon). Nothing is saved. */
    simulateLegend(pseudo = 'Toi') {
      const coop = get().coop
      if (!TEST_PAGE || !coop) return
      keep(true)
      runtime.preview = true
      // Enough eggs to see every part of the coop and to try the Cosmic Nest.
      const lifetime = Math.max(coop.lifetime, 1e13)
      const all = rules.refresh(
        { ...coop, lifetime, total: Math.max(coop.total, lifetime), eggs: Math.max(coop.eggs, COSMIC.base * 2), trophies: TROPHIES.map((t) => t.id), moves: Math.max(coop.moves, 20), legendAt: 0, legendSeen: false },
        Date.now(),
      ).coop
      set({
        coop: all,
        simulating: true,
        legendShow: true,
        feast: { pseudo, until: Date.now() + FEAST.minutes * 60_000 },
        legends: { list: [{ uid: accountSync()?.uid ?? 'me', pseudo, at: Date.now() }], loading: false },
      })
    },

    /** Ends the simulation: the real coop comes back, as it was saved. */
    stopSimulation() {
      if (runtime.preview && runtime.service) reopen()
    },

    /** Shows the finale again (from the trophies). */
    replayLegend: () => set({ legendShow: true }),

    /** The finale was watched: its road rewards, the Pantheon, and it is not shown again by itself. */
    async closeLegend() {
      const coop = get().coop
      set({ legendShow: false })
      if (runtime.preview) {
        set({ coop: { ...coop, legendSeen: true } })
        pushNotice({ kind: 'level', title: '🧪 Simulation', detail: 'Pour de vrai : Poule Céleste, Voie lactée, traînée d’or et titre arrivent sur la route' })
        return
      }
      if (!coop?.legendAt) return
      if (!coop.legendSeen) {
        apply({ ...coop, legendSeen: true }, { sync: true })
        try {
          runtime.service?.grantLegend()
          usePoule.getState().reload()
        } catch (error) {
          console.error(error)
        }
      }
      get().joinPantheon()
    },

    /** Engraves the player's name in the Pantheon (once; needs an account and a pseudo). */
    async joinPantheon() {
      if (runtime.preview) return
      const coop = get().coop
      const sync = accountSync()
      if (!coop?.legendAt || !sync?.uid || coop.claims.includes('legend:pantheon')) return
      try {
        await sync.syncNow?.()
        await sync.joinLegends({ eggs: coop.lifetime, moves: coop.moves })
        apply({ ...get().coop, claims: [...get().coop.claims.slice(-99), 'legend:pantheon'] }, { sync: true })
      } catch (error) {
        console.error(error)
      }
    },

    /** The Pantheon, and the feast when someone became a legend in the last hour. */
    async loadLegends() {
      if (runtime.preview) return
      const sync = accountSync()
      if (!sync?.legends) return
      set({ legends: { ...get().legends, loading: true } })
      try {
        const list = await sync.legends()
        set({ legends: { list, loading: false } })
        const last = list[list.length - 1]
        const until = last ? last.at + FEAST.minutes * 60_000 : 0
        if (until > Date.now()) {
          const was = get().feast
          set({ feast: { pseudo: last.pseudo, until } })
          if (!was) pushNotice({ kind: 'level', title: `🎉 ${last.pseudo} est devenu(e) une Légende !`, detail: 'Toute la basse-cour est en fête : pluie d’œufs dorés' })
          if (get().coop) set({ goldenAt: Math.min(get().goldenAt, nextGoldenAt(get().coop, Date.now())) })
        }
      } catch (error) {
        console.error(error)
        set({ legends: { ...get().legends, loading: false } })
      }
    },

    /* ---------- L'Apothéose (config/apotheosis.js) ---------- */
    apexShow: false,
    rain: null,
    apexList: [],

    /** Test page only: every platinum trophy, in memory, to watch the Apothéose. Nothing is saved. */
    simulateApex(pseudo = 'Toi') {
      const coop = get().coop
      if (!TEST_PAGE || !coop) return
      keep(true)
      runtime.preview = true
      const lifetime = Math.max(coop.lifetime, 1e17)
      const all = rules.refresh(
        {
          ...coop,
          lifetime,
          total: Math.max(coop.total, lifetime),
          trophies: TROPHIES.map((t) => t.id),
          moves: Math.max(coop.moves, 20),
          legendAt: coop.legendAt || Date.now() - 86_400_000,
          legendSeen: true,
          platinum: PLATINUM.map((t) => t.id),
          apexAt: 0,
          apexSeen: false,
        },
        Date.now(),
      ).coop
      set({
        coop: all,
        simulating: true,
        apexShow: true,
        rain: { pseudo, until: Date.now() + APEX_RAIN.minutes * 60_000 },
        apexList: [{ uid: accountSync()?.uid ?? 'me', pseudo, at: Date.now() }],
      })
    },

    replayApex: () => set({ apexShow: true }),

    /* ---------- La pilule (config/matrix.js) ---------- */
    pillShow: false,
    decompileShow: false,
    wakeShow: false,
    creator: null,

    openPill: () => set({ pillShow: true }),
    closePill: () => set({ pillShow: false }),

    /** The blue pill: everything stays; the salon and a title come with it. */
    takeBlue() {
      const next = matrix.takeBluePill(get().coop, Date.now())
      if (!next) return
      set({ pillShow: false })
      apply({ ...next, skin: { ...next.skin, decor: 'salon' } }, { sync: true })
      if (runtime.preview) return
      try {
        runtime.service?.grantMatrix()
        usePoule.getState().reload()
      } catch (error) {
        console.error(error)
      }
    },

    /** The red pill: the save is backed up on the account, then the coop starts again from nothing. */
    async takeRed() {
      const now = Date.now()
      const next = rules.takeRedPill(get().coop, now)
      if (!next) return
      if (!runtime.preview) {
        const sync = accountSync()
        try {
          await sync?.syncNow?.()
          await sync?.backupSave?.(runtime.service.exportSave(), 'pilule-rouge')
        } catch (error) {
          // No account or no network: the memory in the coop still keeps the old farm's story.
          console.error(error)
        }
      }
      set({ pillShow: false, wakeShow: true, fight: null })
      apply(next, { sync: true })
    },

    closeWake: () => set({ wakeShow: false }),

    /** The decompiled farm gives the wand: the farm recompiles in the Matrix's colours. */
    closeDecompile() {
      const next = matrix.grantWand(get().coop, Date.now())
      set({ decompileShow: false })
      if (!next) return
      apply(next, { sync: true })
      if (runtime.preview) return
      try {
        runtime.service?.grantMatrix()
        usePoule.getState().reload()
      } catch (error) {
        console.error(error)
      }
    },

    /** The Creator mode: a sandbox copy of the farm, its console, nothing saved on the account. */
    enterCreator() {
      const coop = get().coop
      if (!coop?.matrix?.wand || runtime.preview) return
      keep(true)
      runtime.preview = true
      set({ coop: loadSandbox() ?? { ...coop }, creator: { prod: 1, golden: 1 } })
    },

    exitCreator() {
      if (get().creator && runtime.service) reopen()
    },

    /** The console: factors, eggs, every hen, any decor. Sandbox only. */
    creatorSet(patch) {
      const { coop, creator } = get()
      if (!creator || !coop) return
      const { prod, golden, eggs, hens, decor } = patch
      set({ creator: { prod: prod ?? creator.prod, golden: golden ?? creator.golden } })
      let next = coop
      if (eggs !== undefined) next = { ...next, eggs, total: Math.max(next.total, eggs), lifetime: Math.max(next.lifetime, eggs) }
      if (hens) next = { ...next, hens: Object.fromEntries(SPECIAL_HENS.map((h) => [h.id, 5])) }
      if (decor) next = { ...next, skins: next.skins.includes(decor) ? next.skins : [...next.skins, decor], skin: { ...next.skin, decor } }
      if (next !== coop) {
        set({ coop: next })
        saveSandbox(next)
      }
    },

    /** The wand holder's creation: undefined while unknown, null when none was sent. */
    myCreation: undefined,

    async loadCreation() {
      const sync = accountSync()
      if (!sync?.myCreation || runtime.preview) return set({ myCreation: get().myCreation ?? null })
      try {
        set({ myCreation: await sync.myCreation() })
      } catch (error) {
        console.error(error)
        set({ myCreation: null })
      }
    },

    /** Sends the creation to Théo (once). Resolves to whether it went. */
    async submitCreation(entry) {
      const sync = accountSync()
      const coop = get().coop
      if (!coop?.matrix?.wand || coop.matrix.created || runtime.preview || !sync?.submitCreation) return false
      try {
        await sync.syncNow?.()
        await sync.submitCreation(entry)
        set({ myCreation: { ...entry, status: 'pending' } })
        apply({ ...get().coop, matrix: { ...get().coop.matrix, created: true } }, { sync: true })
        return true
      } catch (error) {
        console.error(error)
        return false
      }
    },

    /** Test page only: the egg and the choice, in memory. Nothing is saved. */
    simulatePill() {
      const coop = get().coop
      if (!TEST_PAGE || !coop) return
      keep(true)
      runtime.preview = true
      const now = Date.now()
      set({ coop: { ...coop, lifetime: Math.max(coop.lifetime, 1e30), legendAt: now - 9e8, legendSeen: true, apexAt: now - EGG_DELAY - 1000, apexSeen: true, matrix: null }, simulating: true, pillShow: true })
    },

    /** Test page only: the red run at a glitch stage (1 to 6), in memory. Nothing is saved. */
    simulateStage(stage) {
      const coop = get().coop
      if (!TEST_PAGE || !coop) return
      keep(true)
      runtime.preview = true
      const at = STAGES.at(Math.max(0, Math.min(STAGES.length, stage) - 1)).at
      const red = { choice: 'red', at: Date.now(), regret: false, start: Date.now(), memory: matrix.snapshot(coop, Date.now()), wand: 0, created: false }
      set({ coop: { ...coop, lifetime: at * 1.5, total: Math.max(coop.total, at), matrix: red }, simulating: true })
    },


    /** The Apothéose was watched: its road rewards, the Firmament, and it is not shown again by itself. */
    async closeApex() {
      const coop = get().coop
      set({ apexShow: false })
      if (runtime.preview) {
        set({ coop: { ...coop, apexSeen: true } })
        pushNotice({ kind: 'level', title: '🧪 Simulation', detail: 'Pour de vrai : Poule de Platine, Route de platine, traînée prismatique et titre arrivent sur la route' })
        return
      }
      if (!coop?.apexAt) return
      if (!coop.apexSeen) {
        apply({ ...coop, apexSeen: true }, { sync: true })
        try {
          runtime.service?.grantApex()
          usePoule.getState().reload()
        } catch (error) {
          console.error(error)
        }
      }
      get().joinFirmament()
    },

    /** Writes the player's name in the Firmament (once; needs an account and a pseudo). */
    async joinFirmament() {
      if (runtime.preview) return
      const coop = get().coop
      const sync = accountSync()
      if (!coop?.apexAt || !sync?.uid || coop.claims.includes('apex:firmament')) return
      try {
        await sync.syncNow?.()
        await sync.joinApex({ eggs: coop.lifetime })
        apply({ ...get().coop, claims: [...get().coop.claims.slice(-99), 'apex:firmament'] }, { sync: true })
        get().loadApex()
      } catch (error) {
        console.error(error)
      }
    },

    /** The Firmament, and the Platinum Rain when someone reached it lately. */
    async loadApex() {
      if (runtime.preview) return
      const sync = accountSync()
      if (!sync?.apexList) return
      try {
        const list = await sync.apexList()
        set({ apexList: list })
        const last = list[list.length - 1]
        const until = last ? last.at + APEX_RAIN.minutes * 60_000 : 0
        if (until > Date.now()) {
          const was = get().rain
          set({ rain: { pseudo: last.pseudo, until } })
          if (!was) pushNotice({ kind: 'level', title: `💠 ${last.pseudo} a atteint l’Apothéose !`, detail: `Pluie de platine pour tous : production ×${APEX_RAIN.prod}, œufs dorés ×${APEX_RAIN.golden}` })
          if (get().coop) set({ goldenAt: Math.min(get().goldenAt, nextGoldenAt(get().coop, Date.now())) })
        }
      } catch (error) {
        console.error(error)
      }
    },

    buyCosmic() {
      const next = rules.buyCosmic(get().coop)
      if (!next) return
      fxBuy()
      apply(next, { sync: true })
      pushNotice({ kind: 'achievement', title: `🪺 Nid cosmique niveau ${next.cosmic}`, detail: '+25 % de production' })
    },

    /** Christmas elf hens sent by other players: each one once. */
    async loadGifts() {
      const sync = accountSync()
      if (!sync?.uid || !get().coop) return
      try {
        for (const gift of await sync.henGifts()) {
          if (gift.claimed) continue
          const next = rules.receiveGift(get().coop, gift.id)
          if (next) {
            apply(next, { sync: true })
            pushNotice({ kind: 'achievement', title: `🎁 ${gift.fromPseudo} t’offre une Poule Lutine !`, detail: GIFT_WISHES[gift.wish] ?? null })
          }
          sync.claimHenGift(gift.id).catch(() => {})
        }
      } catch (error) {
        console.error(error)
      }
    },

    /** Trades, last month's season and the family event: what needs the account. */
    async loadSocial() {
      const sync = accountSync()
      if (!sync?.uid || !get().coop) return
      set({ social: { ...get().social, loading: true, error: null } })
      try {
        const trades = await sync.trades()
        // Our offers that ended: settle them once (hen back, or the hen asked), then clear them.
        for (const trade of trades) {
          if (trade.from === sync.uid && trade.status !== 'open' && get().coop.trades[trade.id] === 'sent') {
            const next = rules.settleTrade(get().coop, trade)
            if (next) {
              apply(next, { sync: true })
              pushNotice({
                kind: 'level',
                title: trade.status === 'accepted' ? '🤝 Échange accepté' : '↩️ Échange terminé',
                detail: trade.status === 'accepted' ? `${trade.toPseudo} a accepté` : 'Ta poule est revenue',
              })
            }
          }
          if (trade.from === sync.uid && trade.status !== 'open' && get().coop.trades[trade.id] !== 'sent') sync.deleteTrade(trade.id).catch(() => {})
        }
        set({ social: { trades: trades.filter((t) => t.status === 'open'), loading: false, error: null } })
        await get().loadGifts()
        // Last month's coop season: its decor for the top 10, once.
        const prev = new Date()
        prev.setUTCDate(0)
        const month = prev.toISOString().slice(0, 7)
        if (!get().coop.claims.includes(`season:${month}`)) {
          const rank = await sync.coopSeasonRank(month)
          const next = rank && rules.claimSeason(get().coop, month, rank)
          if (next) {
            apply(next, { sync: true })
            pushNotice({ kind: 'achievement', title: `🏆 Saison ${month} : ${rank}ᵉ !`, detail: 'Tu gagnes le décor Ferme dorée' })
          }
        }
      } catch (error) {
        console.error(error)
        set({ social: { ...get().social, loading: false, error: 'Échanges indisponibles pour le moment.' } })
      }
    },

    async offerTrade(to, toPseudo, give, want) {
      if (runtime.preview) return pushNotice({ kind: 'break', title: '🧪 Simulation', detail: 'Rien n’est enregistré pendant la simulation' })
      const sync = accountSync()
      if (!sync || !rules.giveHen(get().coop, give)) return
      try {
        const id = await sync.offerTrade({ to, toPseudo, give, want })
        const next = rules.offerTrade(get().coop, id, give)
        if (!next) {
          await sync.answerTrade(id, 'cancelled').catch(() => {})
          return
        }
        apply(next, { sync: true })
        pushNotice({ kind: 'level', title: '🤝 Offre envoyée', detail: `À ${toPseudo}` })
        get().loadSocial()
      } catch (error) {
        console.error(error)
        pushNotice({ kind: 'break', title: 'Offre impossible pour le moment', detail: null })
      }
    },

    async answerTrade(trade, accept) {
      if (runtime.preview) return pushNotice({ kind: 'break', title: '🧪 Simulation', detail: 'Rien n’est enregistré pendant la simulation' })
      const sync = accountSync()
      if (!sync) return
      const next = accept ? rules.acceptTrade(get().coop, trade) : null
      if (accept && !next) return pushNotice({ kind: 'break', title: 'Tu n’as pas la poule demandée', detail: null })
      try {
        await sync.answerTrade(trade.id, accept ? 'accepted' : 'declined')
        if (next) {
          apply(next, { sync: true })
          usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: 3 } })
        }
        get().loadSocial()
      } catch (error) {
        console.error(error)
        pushNotice({ kind: 'break', title: 'Cet échange n’est plus disponible', detail: null })
        get().loadSocial()
      }
    },

    async cancelTrade(trade) {
      if (runtime.preview) return pushNotice({ kind: 'break', title: '🧪 Simulation', detail: 'Rien n’est enregistré pendant la simulation' })
      const sync = accountSync()
      if (!sync) return
      try {
        await sync.answerTrade(trade.id, 'cancelled')
      } catch (error) {
        console.error(error)
      }
      get().loadSocial()
    },

    claimFamilyEvent() {
      const event = useAccount.getState().teams?.event
      if (!event?.over) return
      const result = rules.claimFamilyEvent(get().coop, event.id, { rank: event.rank, total: event.total })
      if (!result) return
      usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: 10 } })
      apply(result.coop, { sync: true })
      pushNotice({
        kind: 'level',
        title: '🏁 Course des familles',
        detail: `+${result.tickets} tickets${result.fragments ? ` · +${result.fragments} fragment` : ''}`,
      })
    },

    moveHouse(challengeId = null) {
      const result = rules.moveHouse(get().coop, challengeId)
      if (!result) return
      usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: 10 } })
      apply(result.coop, { sync: true })
      pushNotice({ kind: 'level', title: `🚚 Déménagement réussi`, detail: `+${result.gained} plume${result.gained > 1 ? 's' : ''} d’or` })
    },

    /** Le Sommet: Transcendance. */
    transcend() {
      const result = rules.transcend(get().coop)
      if (!result) return
      usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: 50 } })
      apply(result.coop, { sync: true })
      pushNotice({ kind: 'level', title: '🌟 Transcendance', detail: `+${result.gained} Essence · ta ferme et tes mondes repartent de zéro` })
    },

    buyVertu(id) {
      const next = summit.buyVertu(get().coop, id)
      if (!next) return
      fxBuy()
      apply(next, { sync: true })
    },

    /** Equipment: `action` is wear, off (a slot), upgrade or salvage. */
    gear(action, id) {
      const coop = get().coop
      const next =
        action === 'wear' ? summit.wearItem(coop, id) : action === 'off' ? summit.takeOff(coop, id) : action === 'upgrade' ? summit.upgradeItem(coop, id) : action === 'salvage' ? summit.salvageItem(coop, id) : null
      if (!next) return
      fxBuy()
      apply(next, { sync: true })
    },

    fuseGear(ids) {
      const result = summit.fuseItems(get().coop, ids)
      if (!result) return
      usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: 3 } })
      apply(result.coop, { sync: true })
      pushNotice({ kind: 'achievement', title: `✨ ${summit.itemName(result.item)}`, detail: `Fusion réussie : objet ${RARITIES[result.item.r].label.toLowerCase()}` })
    },

    buyPerk(id) {
      const { coop } = get()
      const next = rules.buyPerk(coop, id)
      if (next === coop) return
      fxBuy()
      apply(next, { sync: true })
    },

    /* ---------- Farm layout (domain/farm.js) ---------- */

    /** Applies a layout change (move, path, decoration); `change(coop)` returns the next coop or null. */
    editFarm(change) {
      const next = change(get().coop)
      if (!next || next === get().coop) return false
      apply(next, { sync: true })
      return true
    },

    /* ---------- Sets of hens ---------- */

    /** Puts a saved set on the perch. */
    wearSet(index) {
      const set = get().coop?.sets?.[index]
      if (!set) return
      const { coop, missing } = rules.wearHens(get().coop, set.hens)
      apply(coop, { sync: true })
      const names = missing.map((id) => SPECIAL_HENS.find((h) => h.id === id)?.label).filter(Boolean)
      pushNotice({
        kind: 'achievement',
        title: `${set.icon} ${set.name}`,
        detail: names.length ? `Pas là : ${names.join(', ')} (en expédition ou plus de place)` : 'Tes poules sont installées',
      })
    },

    /** The best hens for a situation, on the perch. */
    wearBest(situationId) {
      const hens = rules.bestHens(get().coop, situationId)
      if (!hens.length) return pushNotice({ kind: 'break', title: 'Aucune poule pour ça', detail: 'Fais éclore des poules spéciales' })
      // Free places keep the hens already on the perch.
      apply(rules.wearHens(get().coop, [...hens, ...get().coop.equipped]).coop, { sync: true })
      const situation = SET_SITUATIONS.find((t) => t.id === situationId)
      pushNotice({ kind: 'achievement', title: `${situation.icon} ${situation.label}`, detail: 'Les meilleures poules pour ça sont installées' })
    },

    saveSet(input) {
      const next = rules.saveSet(get().coop, input)
      if (!next) return false
      apply(next, { sync: true })
      return true
    },

    deleteSet(index) {
      apply(rules.deleteSet(get().coop, index), { sync: true })
    },

    /** A talent's next level, for feathers (config/feathers.js). */
    buyTalent(id, count = 1) {
      // Several levels at once (×10, ×100, as many as the feathers allow: at most 100 000 a tap).
      let next = get().coop
      for (let i = 0; i < Math.min(count, 100_000); i++) {
        const more = rules.buyTalent(next, id)
        if (!more) break
        next = more
      }
      if (next === get().coop) return
      fxBuy()
      apply(next, { sync: true })
    },

    /** Feathers for a ticket or a fragment, a few a day. */
    swapFeathers(kind) {
      const next = rules.swapFeathers(get().coop, kind, Date.now())
      if (!next) return
      fxBuy()
      apply(next, { sync: true })
      const titles = { ticket: '🎟️ +1 ticket de couveuse', fragment: '🧩 +1 fragment d’aventure', shards: '💎 +500 éclats de Tour', chest: '🎁 Un objet d’équipement', climb: '🗼 +1 essai de Tour aujourd’hui' }
      pushNotice({ kind: 'achievement', title: titles[kind], detail: 'Échangé contre des plumes d’or' })
    },
  }
})

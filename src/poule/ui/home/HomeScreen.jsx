import { useShallow } from 'zustand/react/shallow'
import { modeById } from '../../config/modes.js'
import { ADVENT } from '../../config/christmas.js'
import { adventOn } from '../../domain/advent.js'
import { PARK_UNLOCK } from '../../config/park.js'
import { multiplierAt, payoutCents } from '../../domain/multiplier.js'
import { usePoule } from '../../state/usePoule.js'
import { multiplierLabel, tokens } from '../format.js'
import { BarnIcon } from '../icons.jsx'
import { HenSprite } from '../road/sprites.jsx'
import { lookFrom } from '../road/useHenLook.js'
import './home.css'

/** A card of the day: an icon tile, a title, a line and a gauge. */
function DayCard({ tone, icon, title, detail, ratio, onClick }) {
  return (
    <li>
      <button type="button" className={`day-card day-card--${tone}`} onClick={onClick}>
        <span className="day-card__icon" aria-hidden="true">
          {icon}
        </span>
        <b>{title}</b>
        <small>{detail}</small>
        <span className="day-card__gauge" aria-hidden="true">
          <i style={{ width: `${Math.round(Math.min(1, ratio) * 100)}%` }} />
        </span>
      </button>
    </li>
  )
}

/** The home screen: the road in one tap, what is on today, the farm. */
export default function HomeScreen({ go }) {
  const s = usePoule(
    useShallow((state) => ({
      openWheel: state.openWheel,
      wheelInfo: state.wheelInfo,
      balanceCents: state.balanceCents,
      ready: state.phase === 'ready',
      busy: state.busy,
      round: state.round,
      modeId: state.modeId,
      betCents: state.betCents,
      balance: state.balanceCents,
      equipped: state.progression?.equipped,
      owned: state.progression?.owned,
      daily: state.daily,
      missions: state.missions,
      coopLink: state.coopLink,
      advent: state.advent,
      play: state.play,
      setChallenge: state.setChallenge,
      openMissions: state.openMissions,
    })),
  )
  const mode = modeById(s.round?.modeId ?? s.modeId)
  const look = lookFrom(s.equipped, s.owned)
  const canReplay = s.ready && !s.busy && !s.round && s.balance >= s.betCents
  const replay = () => {
    s.play()
    go('jouer')
  }
  const done = s.missions.filter((m) => m.progress >= m.goal).length
  const wheel = s.wheelInfo()
  const noel = adventOn(Date.now())
  const defenseNew = (() => {
    try {
      return !localStorage.getItem('poule_defense_seen')
    } catch {
      return false
    }
  })()
  // The test page shows it to everyone, to try it.
  const parkOpen = (s.coopLink?.lifetime ?? 0) >= PARK_UNLOCK || (typeof location !== 'undefined' && location.pathname.startsWith('/poule-test'))
  const parkNew = (() => {
    try {
      return parkOpen && !localStorage.getItem('poule_park_seen')
    } catch {
      return false
    }
  })()
  const opened = s.advent?.advent.opened.length ?? 0
  const today = s.advent?.boxes.some((box) => box.state === 'today')
  const grain = s.coopLink?.grain ?? 0

  return (
    <main className="screen screen--home">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__road" aria-hidden="true">
          <span className="hero__curb" />
          {[1, 2, 3].map((lane) => (
            <span key={lane} className="hero__lane">
              <b className={lane === 1 ? 'is-next' : ''}>{mode.mystery ? '?' : multiplierLabel(multiplierAt(mode, lane))}</b>
            </span>
          ))}
        </div>
        <div className="hero__hen" aria-hidden="true">
          <HenSprite colors={look.colors} hat={look.hat} neck={look.neck} skin={look.skin} />
        </div>
        <div className="hero__text">
          <small>LA ROUTE</small>
          <h1 id="hero-title">{s.round ? 'Partie en cours !' : 'Prête à traverser ?'}</h1>
          <span>
            {s.round
              ? `Voie ${s.round.lane} · ${multiplierLabel(multiplierAt(mode, s.round.lane || 1))} · ${tokens(payoutCents(s.round.betCents, mode, s.round.lane))} jetons en jeu`
              : `${mode.label} · ${Math.round(mode.survival * 100)} % par voie · jusqu’à ${mode.mystery ? '?' : multiplierLabel(multiplierAt(mode, mode.lanes))}`}
          </span>
        </div>
        <div className="hero__actions">
          <button type="button" className="big big--play" onClick={() => go('jouer')}>
            {s.round ? 'Reprendre' : 'Jouer'}
          </button>
          {!s.round && (
            <button type="button" className="big big--soft" onClick={replay} disabled={!canReplay}>
              Rejouer <small>{tokens(s.betCents)} jetons</small>
            </button>
          )}
        </div>
      </section>

      <div className="home__head">
        <h2>Aujourd’hui</h2>
      </div>
      <ul className="day-cards">
        {noel && (
          <DayCard
            tone="red"
            icon="🎄"
            title="Calendrier"
            detail={today ? 'La case du jour t’attend' : `${opened} / ${ADVENT.days} cases`}
            ratio={opened / ADVENT.days}
            onClick={() => go('noel')}
          />
        )}
        {s.daily && (
          <DayCard
            tone="grape"
            icon={s.daily.tournament ? '🏆' : '🏁'}
            title={s.daily.tournament ? 'Tournoi' : 'Défi du jour'}
            detail={s.daily.left > 0 ? `${s.daily.mode.label} · ${s.daily.left} essai${s.daily.left > 1 ? 's' : ''}` : 'Fait pour aujourd’hui'}
            ratio={1 - s.daily.left / s.daily.max}
            onClick={() => {
              if (s.daily.left > 0 && !s.round) s.setChallenge(true)
              go('jouer')
            }}
          />
        )}
        <DayCard
          tone="gold"
          icon="🎡"
          title="Roue du jour"
          detail={wheel.spun ? 'Reviens demain' : 'Un tour gratuit !'}
          ratio={wheel.spun ? 1 : 0}
          onClick={() => s.openWheel(true)}
        />
        {s.missions.length > 0 && (
          <DayCard
            tone="mint"
            icon="🎯"
            title="Missions"
            detail={`${done} sur ${s.missions.length}`}
            ratio={done / s.missions.length}
            onClick={() => s.openMissions(true)}
          />
        )}
      </ul>

      <button type="button" className={`farm-card card${s.coopLink && !s.coopLink.visited ? ' is-new' : ''}`} onClick={() => go('poulailler')}>
        <span className="farm-card__icon" aria-hidden="true">
          <BarnIcon />
        </span>
        <span className="farm-card__text">
          <b>Ta ferme</b>
          <small>
            {s.coopLink && !s.coopLink.visited
              ? '🎁 Nouveau ! Un nid t’attend en cadeau : tes poules pondent même quand tu n’es pas là'
              : grain > 0
                ? `${grain} grains gagnés sur la route t’attendent`
                : 'Tes poules pondent même quand tu joues'}
          </small>
        </span>
        <span className="farm-card__go">Y aller</span>
      </button>

      <button type="button" className={`farm-card card def-card${defenseNew ? ' is-new' : ''}`} onClick={() => go('defense')}>
        <span className="farm-card__icon def-card__icon" aria-hidden="true">
          🛡️
        </span>
        <span className="farm-card__text">
          <b>Défends la ferme{defenseNew && <i className="def-card__new">Nouveau</i>}</b>
          <small>Arrête les renards avant le poulailler : 6 cartes, un défi par jour, le mode infini</small>
        </span>
        <span className="farm-card__go">Jouer</span>
      </button>

      {parkOpen && (
        <button type="button" className={`farm-card card park-card${parkNew ? ' is-new' : ''}`} onClick={() => go('park')}>
          <span className="farm-card__icon park-card__icon" aria-hidden="true">
            🦖
          </span>
          <span className="farm-card__text">
            <b>Poule Park{parkNew && <i className="def-card__new">Nouveau</i>}</b>
            <small>Fouille, fais éclore et croise des poules préhistoriques, ouvre ton parc et combats dans l’arène</small>
          </span>
          <span className="farm-card__go">Y aller</span>
        </button>
      )}
    </main>
  )
}

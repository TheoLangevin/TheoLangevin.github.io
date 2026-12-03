import { eggs } from '../coop/format.js'
import { useShallow } from 'zustand/react/shallow'
import { upgradeById } from '../../config/upgrades.js'
import { useAccount } from '../../state/useAccount.js'
import { count, multiplierLabel, tokens } from '../format.js'
import { divisionById } from '../../domain/leagues.js'
import { canChallenge } from '../duels/Duels.jsx'
import Mannequin from '../road/Mannequin.jsx'
import { useState } from 'react'
import Dialog from './Dialog.jsx'
import FarmVisit from '../coop/FarmVisit.jsx'
import { TROPHIES } from '../../config/coop.js'

const NOTHING = {}

/** Another player's public profile: their hen as dressed, and their records. */
export default function PlayerSheet() {
  const { player, me, close, openChallenge, challengeable } = useAccount(
    useShallow((state) => ({
      player: state.player,
      me: state.user?.uid,
      close: state.closePlayer,
      openChallenge: state.openChallenge,
      challengeable: canChallenge(state, state.player && { uid: state.player.uid, pseudo: state.player.profile.pseudo }),
    })),
  )
  const [visit, setVisit] = useState(false)
  if (!player) return null
  const { profile, loading, error } = player
  const look = profile.look ?? NOTHING
  const worn = ['skin', 'hat', 'neck', 'plumage', 'trail', 'road', 'party']
    .map((slot) => upgradeById(look[slot]))
    .filter(Boolean)
  const figures = [
    ['Ligue', divisionById(profile.division)?.label ?? '—'],
    ['PL', profile.lp != null ? count(profile.lp) : '—'],
    ['Niveau', profile.level ? count(profile.level) : '—'],
    ['XP', profile.xp != null ? count(profile.xp) : '—'],
    ['Jetons', profile.tokens != null ? tokens(profile.tokens) : '—'],
    ['Record', profile.bestMultiplier ? multiplierLabel(profile.bestMultiplier) : '—'],
    ['Voies d’affilée', profile.bestLanes != null ? count(profile.bestLanes) : '—'],
  ]
  const badges = [
    profile.coopEggs > 0 && `🥚 ${eggs(profile.coopEggs)} œufs`,
    profile.coopTrophies >= TROPHIES.length && '👑 Légende du Poulailler',
    profile.coopTrophies > 0 && `🏆 ${profile.coopTrophies} trophées`,
    profile.coopFarm?.wins > 0 && `🏆 Plus belle ferme ×${profile.coopFarm.wins}`,
    profile.coopWorlds > 0 && `🌀 ${profile.coopWorlds} monde${profile.coopWorlds > 1 ? 's' : ''}`,
  ].filter(Boolean)

  return (
    <Dialog
      title={profile.pseudo ?? 'Joueur'}
      onClose={close}
      actions={
        challengeable && (
          <button
            type="button"
            className="big big--play"
            onClick={() => openChallenge({ uid: player.uid, pseudo: profile.pseudo })}
          >
            ⚔️ Défier {profile.pseudo}
          </button>
        )
      }
    >
      <div className="player" aria-busy={loading}>
        <Mannequin equipped={look} size="large" />
        {player.uid === me && <p className="player__me">C’est vous !</p>}
        {error && <p className="note">{error}</p>}
        {badges.length > 0 && (
          <p className="player__badges" aria-label="Poulailler">
            {badges.map((badge) => (
              <span key={badge}>{badge}</span>
            ))}
          </p>
        )}
        {profile.coopFarm && player.uid !== me && (
          <button type="button" className="coop-buy farm-visit__open" onClick={() => setVisit(true)}>
            🏡 Visiter sa ferme
          </button>
        )}
        {visit && profile.coopFarm && (
          <FarmVisit uid={player.uid} pseudo={profile.pseudo ?? 'Joueur'} farm={profile.coopFarm} lifetime={profile.coopEggs ?? 0} onClose={() => setVisit(false)} />
        )}
        <dl className="figures">
          {figures.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {worn.length > 0 && (
          <>
            <h3 className="sheet__h">Sa tenue</h3>
            <ul className="player__worn">
              {worn.map((item) => (
                <li key={item.id}>{item.label}</li>
              ))}
            </ul>
          </>
        )}
        {!loading && worn.length === 0 && !error && <p className="note">Une poule nature, sans accessoire.</p>}
      </div>
    </Dialog>
  )
}

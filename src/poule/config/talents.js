/**
 * Talents: permanent upgrades of the hen, bought with tokens, level by level.
 * They never touch the odds of a lane (the draw stays the one the mode
 * shows): they add to what a round gives. Daily challenge, tournament and duel
 * rounds are played without them, so those stay equal for everyone.
 *
 * Together they must never make the road pay more than it takes: the modes
 * give back 95.5 % of the bets, so Bec d'or stays small (+2.5 % at most)
 * and Assurance gives back at most INSURANCE_DAILY_CAP a day and per level
 * (Dec. 2026: with +5 % and an unlimited 40 % refund, cashing after one lane
 * of Hardcore paid about +16 % per round on average).
 */

/** Tokens (cents) Assurance may give back a day, per level. */
export const INSURANCE_DAILY_CAP = 1000 * 100

const t = (tokens) => tokens * 100

export const TALENTS = Object.freeze(
  [
    {
      id: 'instinct',
      icon: '🧠',
      label: 'Instinct',
      effect: (level) => `+${level * 5} % d’XP par partie`,
      costs: [t(10000), t(25000), t(50000), t(100000), t(200000)],
    },
    {
      id: 'golden-beak',
      icon: '🪙',
      label: 'Bec d’or',
      effect: (level) => `+${String(level * 0.5).replace('.', ',')} % sur chaque encaissement`,
      costs: [t(20000), t(50000), t(100000), t(200000), t(400000)],
    },
    {
      id: 'insurance',
      icon: '🛡️',
      label: 'Assurance',
      effect: (level) => `${level * 8} % de la mise rendus si la poule se fait écraser (jusqu’à ${(level * 1000).toLocaleString('fr-FR')} jetons par jour)`,
      costs: [t(15000), t(35000), t(75000), t(150000), t(300000)],
    },
    {
      id: 'second-wind',
      icon: '🔋',
      label: 'Second souffle',
      effect: (level) => `Recharge de jetons +${level * 50} %`,
      costs: [t(5000), t(15000), t(40000)],
    },
  ].map((talent) => Object.freeze({ ...talent, max: talent.costs.length })),
)

export const talentById = (id) => TALENTS.find((talent) => talent.id === id) ?? null

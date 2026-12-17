/**
 * The cloud contract the sync service talks to. Implemented on Firestore by
 * firebase/createFirestoreCloud.js, and in memory by createMemoryCloud below
 * (tests).
 *
 * @typedef {object} Cloud
 * @property {(uid: string) => Promise<{ rev: number, save: object } | null>} loadSave
 * @property {(uid: string, save: object, expectedRev: number) => Promise<number>} pushSave
 *   new revision; throws CloudConflictError if the cloud is no longer at expectedRev
 * @property {(uid: string) => Promise<string | null>} myPseudo
 * @property {(uid: string, pseudo: string, entry: object, seasonEntry: object) => Promise<void>} claimPseudo
 *   throws PseudoTakenError if someone else has it; writes both board lines
 * @property {(uid: string, entry: object, seasonEntry: object, dailyEntry?: object | null) => Promise<void>} publishEntry
 *   the all-time line, this week's line (seasonEntry.season says which week) and today's daily challenge line
 * @property {(season: string, score: number) => Promise<object | null>} seasonAbove  the player just above a score
 * @property {(day: string, size?: number) => Promise<object[]>} dailyBoard  by best multiplier
 * @property {(day: string, uid: string) => Promise<object | null>} dailyEntryOf
 * @property {(day: string, best: number) => Promise<{ rank: number, total: number }>} dailyRank
 * @property {() => string} newTeamId
 * @property {(id: string, team: object) => Promise<void>} createTeam
 * @property {(id: string, uid: string, pseudo: string) => Promise<void>} joinTeam
 * @property {(id: string, uid: string) => Promise<void>} leaveTeam  the last one out deletes it
 * @property {(size?: number) => Promise<object[]>} teams
 * @property {(size?: number) => Promise<object[]>} teamLines  leaderboard lines with a team
 * @property {(item: object) => Promise<void>} postFeed
 * @property {(size?: number) => Promise<object[]>} feed  newest first
 * @property {() => string} newDuelId
 * @property {(id: string, duel: object) => Promise<void>} createDuel
 * @property {(id: string, patch: object) => Promise<void>} updateDuel  dotted keys allowed (scores.uid)
 * @property {(uid: string) => Promise<object[]>} duelsOf  both sides
 * @property {(uid: string, pseudo: string, season: string) => Promise<void>} removeEntry
 * @property {(by: 'xp' | 'tokens' | 'bestMultiplier', size?: number) => Promise<object[]>} leaderboard
 * @property {(season: string, size?: number) => Promise<object[]>} seasonBoard  by weekly score
 * @property {(uid: string) => Promise<object | null>} profileOf  a player's public profile (their all-time line)
 * @property {(season: string, uid: string) => Promise<object | null>} seasonEntryOf
 * @property {(max?: number) => Promise<{ users: object[], profiles: object[] }>} adminOverview
 *   admin only: every save ({ uid, rev, createdAt, updatedAt, save }) and the pseudos
 * @property {(season: string, score: number) => Promise<{ rank: number, total: number }>} seasonRank
 *   rank = players with a higher score + 1; total = players who scored
 */

export class CloudConflictError extends Error {
  constructor(rev) {
    super('The account was updated from another device')
    this.rev = rev
  }
}

export class PseudoTakenError extends Error {
  constructor(pseudo) {
    super(`Pseudo ${pseudo} is taken`)
    this.pseudo = pseudo
  }
}

export function createMemoryCloud() {
  const users = new Map()
  const pseudos = new Map()
  const entries = new Map()
  const seasons = new Map()
  const days = new Map()
  const duels = new Map()
  const teams = new Map()
  const feedItems = []
  const ideas = new Map()
  const coopSeasons = new Map()
  const bossDays = new Map()
  const defenseWeeks = new Map()
  const parkWeeks = new Map()
  const towerWeeks = new Map()
  const trades = new Map()
  const henGifts = new Map()
  const legends = new Map()
  const apex = new Map()
  const backups = new Map()
  const creations = new Map()
  const contests = new Map()
  const council = new Map()
  const blessed = new Map()
  const contest = (week) => {
    if (!contests.has(week)) contests.set(week, { farms: new Map(), votes: new Set() })
    return contests.get(week)
  }
  let nextTeam = 1
  let nextDuel = 1
  const copy = (value) => structuredClone(value)
  const season = (id) => {
    if (!seasons.has(id)) seasons.set(id, new Map())
    return seasons.get(id)
  }
  const putSeason = (uid, { season: id, ...line }) => season(id).set(uid, line)
  const day = (id) => {
    if (!days.has(id)) days.set(id, new Map())
    return days.get(id)
  }
  const putDaily = (uid, line) => {
    if (!line) return
    const { day: id, ...rest } = line
    day(id).set(uid, rest)
  }

  return {
    users,
    entries,
    seasons,
    days,
    duels,
    async loadSave(uid) {
      return users.has(uid) ? copy(users.get(uid)) : null
    },
    async pushSave(uid, save, expectedRev) {
      const currentRev = users.get(uid)?.rev ?? 0
      if (currentRev !== expectedRev) throw new CloudConflictError(currentRev)
      users.set(uid, { rev: currentRev + 1, save: copy(save) })
      return currentRev + 1
    },
    async myPseudo(uid) {
      return entries.get(uid)?.pseudo ?? null
    },
    async claimPseudo(uid, pseudo, entry, seasonEntry, dailyEntry = null) {
      const key = pseudo.toLowerCase()
      if (pseudos.has(key) && pseudos.get(key) !== uid) throw new PseudoTakenError(pseudo)
      const previous = entries.get(uid)?.pseudo
      if (previous && previous.toLowerCase() !== key) pseudos.delete(previous.toLowerCase())
      pseudos.set(key, uid)
      entries.set(uid, { ...entry, pseudo })
      putSeason(uid, { ...seasonEntry, pseudo })
      if (dailyEntry) putDaily(uid, { ...dailyEntry, pseudo })
    },
    async publishEntry(uid, entry, seasonEntry, dailyEntry = null) {
      entries.set(uid, { ...entry })
      putSeason(uid, seasonEntry)
      putDaily(uid, dailyEntry)
    },
    async seasonAbove(id, score) {
      const above = [...season(id).entries()]
        .map(([uid, line]) => ({ uid, ...line }))
        .filter((line) => line.score > score)
        .sort((a, b) => a.score - b.score)
      return above[0] ?? null
    },
    async dailyBoard(id, size = 20) {
      return [...day(id).entries()]
        .map(([uid, line]) => ({ uid, ...line }))
        .sort((a, b) => b.best - a.best)
        .slice(0, size)
    },
    async dailyEntryOf(id, uid) {
      const line = day(id).get(uid)
      return line ? { uid, ...line } : null
    },
    async dailyRank(id, best) {
      const values = [...day(id).values()].map((line) => line.best)
      return { rank: values.filter((value) => value > best).length + 1, total: values.length }
    },
    async removeEntry(uid, pseudo, seasonId) {
      entries.delete(uid)
      pseudos.delete(pseudo.toLowerCase())
      season(seasonId).delete(uid)
    },
    async leaderboard(by, size = 20) {
      return [...entries.entries()]
        .map(([uid, entry]) => ({ uid, ...entry }))
        .sort((a, b) => b[by] - a[by])
        .slice(0, size)
    },
    async seasonBoard(id, size = 20) {
      return [...season(id).entries()]
        .map(([uid, line]) => ({ uid, ...line }))
        .filter((line) => line.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, size)
    },
    newTeamId: () => `team${String(nextTeam++).padStart(4, '0')}`,
    async createTeam(id, team) {
      teams.set(id, copy(team))
    },
    async joinTeam(id, uid, pseudo) {
      const team = teams.get(id)
      if (!team.members.includes(uid)) team.members.push(uid)
      team.pseudos[uid] = pseudo
    },
    async leaveTeam(id, uid) {
      const team = teams.get(id)
      if (!team) return
      if (team.members.length <= 1) teams.delete(id)
      else {
        team.members = team.members.filter((member) => member !== uid)
        delete team.pseudos[uid]
      }
    },
    async teams() {
      return [...teams.entries()].map(([id, team]) => ({ ...copy(team), id }))
    },
    async teamLines() {
      return [...entries.entries()].filter(([, entry]) => entry.team).map(([uid, entry]) => ({ uid, ...entry }))
    },
    async postFeed(item) {
      feedItems.push(copy(item))
    },
    async publishCoop(uid, season, boss, defense = null) {
      if (defense) {
        if (!defenseWeeks.has(defense.week)) defenseWeeks.set(defense.week, new Map())
        defenseWeeks.get(defense.week).set(uid, { pseudo: defense.pseudo, wave: defense.wave })
      }
      if (season) {
        if (!coopSeasons.has(season.month)) coopSeasons.set(season.month, new Map())
        coopSeasons.get(season.month).set(uid, { pseudo: season.pseudo, eggs: season.eggs })
      }
      if (boss) {
        if (!bossDays.has(boss.day)) bossDays.set(boss.day, new Map())
        bossDays.get(boss.day).set(uid, { pseudo: boss.pseudo, score: boss.score })
      }
    },
    async coopSeasonBoard(month, size = 20) {
      return [...(coopSeasons.get(month) ?? new Map()).entries()].map(([uid, l]) => ({ uid, ...l })).sort((a, b) => b.eggs - a.eggs).slice(0, size)
    },
    async coopSeasonRank(month, uid) {
      const all = coopSeasons.get(month) ?? new Map()
      const mine = all.get(uid)
      if (!mine) return null
      return [...all.values()].filter((l) => l.eggs > mine.eggs).length + 1
    },
    async publishPark(uid, line) {
      if (!parkWeeks.has(line.week)) parkWeeks.set(line.week, new Map())
      parkWeeks.get(line.week).set(uid, { pseudo: line.pseudo, rating: line.rating, team: line.team })
    },
    async publishTower(uid, line) {
      if (!towerWeeks.has(line.week)) towerWeeks.set(line.week, new Map())
      towerWeeks.get(line.week).set(uid, { pseudo: line.pseudo, floor: line.floor })
    },
    async towerBoard(week, size = 20) {
      return [...(towerWeeks.get(week) ?? new Map()).entries()].map(([uid, l]) => ({ uid, ...l })).sort((a, b) => b.floor - a.floor).slice(0, size)
    },
    async parkBoard(week, size = 50) {
      return [...(parkWeeks.get(week) ?? new Map()).entries()].map(([uid, l]) => ({ uid, ...l })).sort((a, b) => b.rating - a.rating).slice(0, size)
    },
    async defenseBoard(week, size = 20) {
      return [...(defenseWeeks.get(week) ?? new Map()).entries()].map(([uid, l]) => ({ uid, ...l })).sort((a, b) => b.wave - a.wave).slice(0, size)
    },
    async bossBoard(day, size = 20) {
      return [...(bossDays.get(day) ?? new Map()).entries()].map(([uid, l]) => ({ uid, ...l })).sort((a, b) => b.score - a.score).slice(0, size)
    },
    async createTrade(id, trade) {
      trades.set(id, { ...copy(trade), createdAt: Date.now(), updatedAt: Date.now() })
    },
    async tradesOf(uid) {
      return [...trades.entries()].filter(([, t]) => t.from === uid || t.to === uid).map(([id, t]) => ({ ...copy(t), id }))
    },
    async setTradeStatus(id, status) {
      const t = trades.get(id)
      if (!t || t.status !== 'open') throw new Error('trade-closed')
      t.status = status
    },
    async deleteTrade(id) {
      trades.delete(id)
    },
    async councilEvents(now, size = 10) {
      return [...council.values()].filter((e) => e.until > now - 3_600_000).sort((a, b) => b.until - a.until).slice(0, size)
    },
    async createCouncilEvent(id, event) {
      if (council.has(id)) throw new Error('already')
      council.set(id, { ...event, id, at: Date.now() })
    },
    async blessings(uid) {
      return [...blessed.values()].filter((b) => b.to === uid)
    },
    async bless(id, blessing) {
      if (blessed.has(id)) throw new Error('already')
      blessed.set(id, { ...blessing, id })
    },
    async voteFarm(week, owner, voter, pseudo) {
      const c = contest(week)
      if (owner === voter) throw new Error('own-farm')
      const id = `${owner}_${voter}`
      const farm = c.farms.get(owner) ?? { votes: 0, pseudo }
      if (c.votes.has(id)) return farm.votes
      c.votes.add(id)
      c.farms.set(owner, { votes: farm.votes + 1, last: voter, pseudo })
      return farm.votes + 1
    },
    async farmVotes(week, owner, voter) {
      const c = contest(week)
      return { votes: c.farms.get(owner)?.votes ?? 0, voted: c.votes.has(`${owner}_${voter}`) }
    },
    async contestTop(week, size = 10) {
      return [...contest(week).farms.entries()]
        .map(([uid, f]) => ({ uid, pseudo: f.pseudo, votes: f.votes }))
        .sort((a, b) => b.votes - a.votes)
        .slice(0, size)
    },
    async joinLegends(uid, entry) {
      if (!legends.has(uid)) legends.set(uid, { ...copy(entry), at: Date.now() })
    },
    async backupSave(uid, save, reason) {
      backups.set(uid, { save: copy(save), reason, at: Date.now() })
    },
    async submitCreation(uid, entry) {
      creations.set(uid, { ...copy(entry), status: 'pending', at: Date.now() })
    },
    async myCreation(uid) {
      return creations.has(uid) ? { ...copy(creations.get(uid)), uid } : null
    },
    async creations(size = 100) {
      return [...creations.entries()].map(([uid, c]) => ({ ...copy(c), uid })).sort((a, b) => b.at - a.at).slice(0, size)
    },
    async setCreationStatus(uid, status) {
      if (creations.has(uid)) creations.get(uid).status = status
    },
    async joinApex(uid, entry) {
      if (!apex.has(uid)) apex.set(uid, { ...copy(entry), at: Date.now() })
    },
    async apexList(size = 50) {
      return [...apex.entries()].map(([uid, l]) => ({ ...copy(l), uid })).sort((a, b) => a.at - b.at).slice(0, size)
    },
    async legends(size = 100) {
      return [...legends.entries()].map(([uid, l]) => ({ ...copy(l), uid })).sort((a, b) => a.at - b.at).slice(0, size)
    },
    async pseudoOwner(name) {
      const key = String(name).trim().toLowerCase()
      return pseudos.has(key) ? { uid: pseudos.get(key), pseudo: String(name).trim() } : null
    },
    async createHenGift(id, gift) {
      if (henGifts.has(id)) throw new Error('gift-exists')
      henGifts.set(id, { ...copy(gift), claimed: false, createdAt: Date.now() })
    },
    async henGiftsTo(uid) {
      return [...henGifts.entries()].filter(([, g]) => g.to === uid).map(([id, g]) => ({ ...copy(g), id }))
    },
    async claimHenGift(id) {
      const gift = henGifts.get(id)
      if (gift) gift.claimed = true
    },
    async suggestions(size = 50) {
      return [...ideas.entries()].map(([id, idea]) => ({ ...copy(idea), id })).sort((a, b) => b.createdAt - a.createdAt).slice(0, size)
    },
    async suggestionExists(id) {
      return ideas.has(id)
    },
    async postSuggestion(id, idea) {
      if (ideas.has(id)) throw new Error('exists')
      ideas.set(id, { ...copy(idea), createdAt: Date.now() })
    },
    async voteSuggestion(id, uid) {
      const idea = ideas.get(id)
      if (idea && !idea.votes.includes(uid)) idea.votes.push(uid)
    },
    async answerSuggestion(id, { status, reply }) {
      const idea = ideas.get(id)
      if (idea) Object.assign(idea, { status, reply })
    },
    async feed(size = 15) {
      return [...feedItems].sort((a, b) => b.at - a.at).slice(0, size)
    },
    newDuelId: () => `duel${String(nextDuel++).padStart(4, '0')}`,
    async createDuel(id, duel) {
      duels.set(id, copy(duel))
    },
    async updateDuel(id, patch) {
      const duel = duels.get(id)
      for (const [key, value] of Object.entries(patch)) {
        const [head, sub] = key.split('.')
        if (sub) duel[head] = { ...duel[head], [sub]: value }
        else duel[key] = value
      }
    },
    async duelsOf(uid) {
      return [...duels.entries()]
        .filter(([, duel]) => duel.from.uid === uid || duel.to.uid === uid)
        .map(([id, duel]) => ({ ...copy(duel), id }))
    },
    async profileOf(uid) {
      return entries.has(uid) ? { uid, ...entries.get(uid) } : null
    },
    async seasonEntryOf(id, uid) {
      const line = season(id).get(uid)
      return line ? { uid, ...line } : null
    },
    async adminOverview() {
      return {
        users: [...users.entries()].map(([uid, entry]) => ({
          uid,
          rev: entry.rev,
          createdAt: entry.createdAt ?? null,
          updatedAt: entry.updatedAt ?? null,
          save: copy(entry.save),
        })),
        profiles: [...entries.entries()].map(([uid, entry]) => ({ uid, pseudo: entry.pseudo })),
      }
    },
    async seasonRank(id, score) {
      const scores = [...season(id).values()].map((line) => line.score)
      return {
        rank: scores.filter((value) => value > score).length + 1,
        total: scores.filter((value) => value > 0).length,
      }
    },
  }
}

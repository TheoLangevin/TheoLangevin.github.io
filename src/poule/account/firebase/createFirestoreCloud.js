import { CloudConflictError, PseudoTakenError } from '../cloud.js'

/**
 * Cloud contract (see account/cloud.js) on Cloud Firestore.
 *
 *   users/{uid}          { save, rev, createdAt, updatedAt }       private
 *   pseudos/{lowercase}  { uid, pseudo }                           public, unique names
 *   leaderboard/{uid}    { pseudo, look, title, level, xp, tokens, bestMultiplier, bestLanes, updatedAt }  public,
 *                        also a player's public profile (look = what their hen wears)
 *   seasons/{week}/entries/{uid}  { pseudo, title, level, score, bestMultiplier, league, updatedAt }  public
 *   duels/{id}                    { from, to, mode, stake, status, createdAt, expiresAt, scores }  its two players only
 *   teams/{id}                    { name, owner, members, pseudos, createdAt }  public, members join and leave themselves
 *   feed/{id}                     { uid, pseudo, kind, mult, mode, lanes, other, at }  public, the activity feed
 *   daily/{day}/entries/{uid}     { pseudo, title, best, tries, updatedAt }  public, the daily challenge
 *
 * firestore.rules enforces who may write what.
 */
export function createFirestoreCloud({ db, firestoreSdk }) {
  const {
    doc,
    getDoc,
    runTransaction,
    serverTimestamp,
    writeBatch,
    collection,
    query,
    orderBy,
    limit,
    getDocs,
    where,
    getCountFromServer,
    setDoc,
    updateDoc,
    addDoc,
    deleteDoc,
    arrayUnion,
    arrayRemove,
    deleteField,
  } = firestoreSdk

  const userRef = (uid) => doc(db, 'users', uid)
  const pseudoRef = (pseudo) => doc(db, 'pseudos', pseudo.toLowerCase())
  const entryRef = (uid) => doc(db, 'leaderboard', uid)
  const seasonRef = (season, uid) => doc(db, 'seasons', season, 'entries', uid)
  const dailyRef = (day, uid) => doc(db, 'daily', day, 'entries', uid)
  const seasonLine = ({ season, ...line }) => ({ ...line, updatedAt: serverTimestamp() })
  const dailyLine = ({ day, ...line }) => ({ ...line, updatedAt: serverTimestamp() })
  const rows = (snap) => snap.docs.map((entry) => ({ ...entry.data(), uid: entry.id, updatedAt: undefined }))

  return {
    async loadSave(uid) {
      const snap = await getDoc(userRef(uid))
      if (!snap.exists()) return null
      const data = snap.data()
      return { rev: data.rev ?? 0, save: data.save ?? null }
    },

    /** Writes the save as revision expectedRev + 1, if the cloud is still at expectedRev. */
    async pushSave(uid, save, expectedRev) {
      return runTransaction(db, async (transaction) => {
        const ref = userRef(uid)
        const snap = await transaction.get(ref)
        const currentRev = snap.exists() ? (snap.data().rev ?? 0) : 0
        if (currentRev !== expectedRev) throw new CloudConflictError(currentRev)
        const rev = currentRev + 1
        if (snap.exists()) transaction.update(ref, { save, rev, updatedAt: serverTimestamp() })
        else transaction.set(ref, { save, rev, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
        return rev
      })
    },

    async myPseudo(uid) {
      const snap = await getDoc(entryRef(uid))
      return snap.exists() ? snap.data().pseudo : null
    },

    /** Claims a unique pseudo, frees the previous one, and publishes the leaderboard line. */
    async claimPseudo(uid, pseudo, entry, seasonEntry, dailyEntry = null) {
      await runTransaction(db, async (transaction) => {
        const wanted = pseudoRef(pseudo)
        const [taken, current] = await Promise.all([transaction.get(wanted), transaction.get(entryRef(uid))])
        if (taken.exists() && taken.data().uid !== uid) throw new PseudoTakenError(pseudo)
        const previous = current.exists() ? current.data().pseudo : null
        if (previous && previous.toLowerCase() !== pseudo.toLowerCase()) transaction.delete(pseudoRef(previous))
        if (!taken.exists()) transaction.set(wanted, { uid, pseudo })
        transaction.set(entryRef(uid), { ...entry, pseudo, updatedAt: serverTimestamp() })
        transaction.set(seasonRef(seasonEntry.season, uid), seasonLine({ ...seasonEntry, pseudo }))
        if (dailyEntry) transaction.set(dailyRef(dailyEntry.day, uid), dailyLine({ ...dailyEntry, pseudo }))
      })
    },

    /** Updates the leaderboard line (the pseudo must already be claimed). */
    async publishEntry(uid, entry, seasonEntry, dailyEntry = null) {
      const batch = writeBatch(db)
      batch.set(entryRef(uid), { ...entry, updatedAt: serverTimestamp() })
      batch.set(seasonRef(seasonEntry.season, uid), seasonLine(seasonEntry))
      if (dailyEntry) batch.set(dailyRef(dailyEntry.day, uid), dailyLine(dailyEntry))
      await batch.commit()
    },

    /** Leaves the leaderboard and frees the pseudo. */
    async removeEntry(uid, pseudo, season) {
      const batch = writeBatch(db)
      batch.delete(entryRef(uid))
      batch.delete(seasonRef(season, uid))
      batch.delete(pseudoRef(pseudo))
      await batch.commit()
    },

    /** The top players of all time by 'xp', 'tokens' or 'bestMultiplier'. */
    async leaderboard(by, size = 20) {
      return rows(await getDocs(query(collection(db, 'leaderboard'), orderBy(by, 'desc'), limit(size))))
    },

    /** The top players of a week, by weekly score. */
    async seasonBoard(season, size = 20) {
      const entries = collection(db, 'seasons', season, 'entries')
      return rows(await getDocs(query(entries, where('score', '>', 0), orderBy('score', 'desc'), limit(size))))
    },

    /** The player just above `score` this week (the rival to overtake), or null. */
    async seasonAbove(season, score) {
      const entries = collection(db, 'seasons', season, 'entries')
      const found = rows(await getDocs(query(entries, where('score', '>', score), orderBy('score', 'asc'), limit(1))))
      return found[0] ?? null
    },

    /** The day's challenge board, by best multiplier. */
    async dailyBoard(day, size = 20) {
      const entries = collection(db, 'daily', day, 'entries')
      return rows(await getDocs(query(entries, orderBy('best', 'desc'), limit(size))))
    },

    async dailyEntryOf(day, uid) {
      const snap = await getDoc(dailyRef(day, uid))
      return snap.exists() ? { ...snap.data(), uid, updatedAt: undefined } : null
    },

    async dailyRank(day, best) {
      const entries = collection(db, 'daily', day, 'entries')
      const [above, all] = await Promise.all([
        getCountFromServer(query(entries, where('best', '>', best))),
        getCountFromServer(entries),
      ])
      return { rank: above.data().count + 1, total: all.data().count }
    },

    newTeamId: () => doc(collection(db, 'teams')).id,

    async createTeam(id, team) {
      await setDoc(doc(db, 'teams', id), team)
    },

    async joinTeam(id, uid, pseudo) {
      await updateDoc(doc(db, 'teams', id), { members: arrayUnion(uid), [`pseudos.${uid}`]: pseudo })
    },

    /** Leaves a team; the last member to leave deletes it. */
    async leaveTeam(id, uid) {
      const ref = doc(db, 'teams', id)
      const snap = await getDoc(ref)
      if (!snap.exists()) return
      if ((snap.data().members ?? []).length <= 1) await deleteDoc(ref)
      else await updateDoc(ref, { members: arrayRemove(uid), [`pseudos.${uid}`]: deleteField() })
    },

    async teams(size = 50) {
      return (await getDocs(query(collection(db, 'teams'), limit(size)))).docs.map((entry) => ({ ...entry.data(), id: entry.id }))
    },

    /** Leaderboard lines of players in a team: { uid, team, lp, pseudo }. */
    async teamLines(size = 500) {
      return rows(await getDocs(query(collection(db, 'leaderboard'), where('team', '!=', null), limit(size))))
    },

    async postFeed(item) {
      await addDoc(collection(db, 'feed'), item)
    },

    /** This month's coop season line and today's boss line (each may be null). */
    async publishCoop(uid, season, boss, defense = null) {
      const batch = writeBatch(db)
      if (defense) batch.set(doc(db, 'defense', defense.week, 'entries', uid), { pseudo: defense.pseudo, wave: defense.wave, updatedAt: serverTimestamp() })
      if (season) batch.set(doc(db, 'coopSeasons', season.month, 'entries', uid), { pseudo: season.pseudo, eggs: season.eggs, updatedAt: serverTimestamp() })
      if (boss) batch.set(doc(db, 'bosses', boss.day, 'entries', uid), { pseudo: boss.pseudo, score: boss.score, updatedAt: serverTimestamp() })
      await batch.commit()
    },
    async coopSeasonBoard(month, size = 20) {
      return rows(await getDocs(query(collection(db, 'coopSeasons', month, 'entries'), orderBy('eggs', 'desc'), limit(size))))
    },
    async coopSeasonRank(month, uid) {
      const mine = await getDoc(doc(db, 'coopSeasons', month, 'entries', uid))
      if (!mine.exists()) return null
      const above = await getCountFromServer(query(collection(db, 'coopSeasons', month, 'entries'), where('eggs', '>', mine.data().eggs)))
      return above.data().count + 1
    },
    async publishPark(uid, line) {
      await setDoc(doc(db, 'park', line.week, 'teams', uid), { pseudo: line.pseudo, rating: line.rating, team: line.team, updatedAt: serverTimestamp() })
    },
    async parkBoard(week, size = 50) {
      return rows(await getDocs(query(collection(db, 'park', week, 'teams'), orderBy('rating', 'desc'), limit(size))))
    },
    async publishTower(uid, line) {
      await setDoc(doc(db, 'tower', line.week, 'entries', uid), { pseudo: line.pseudo, floor: line.floor, updatedAt: serverTimestamp() })
    },
    async towerBoard(week, size = 20) {
      return rows(await getDocs(query(collection(db, 'tower', week, 'entries'), orderBy('floor', 'desc'), limit(size))))
    },
    async defenseBoard(week, size = 20) {
      return rows(await getDocs(query(collection(db, 'defense', week, 'entries'), orderBy('wave', 'desc'), limit(size))))
    },
    async bossBoard(day, size = 20) {
      return rows(await getDocs(query(collection(db, 'bosses', day, 'entries'), orderBy('score', 'desc'), limit(size))))
    },
    async createTrade(id, trade) {
      await setDoc(doc(db, 'trades', id), { ...trade, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
    },
    async tradesOf(uid) {
      const [sent, received] = await Promise.all([
        getDocs(query(collection(db, 'trades'), where('from', '==', uid), limit(50))),
        getDocs(query(collection(db, 'trades'), where('to', '==', uid), limit(50))),
      ])
      return [...sent.docs, ...received.docs].map((entry) => ({ ...entry.data(), id: entry.id, createdAt: entry.data().createdAt?.toMillis?.() ?? 0 }))
    },
    async setTradeStatus(id, status) {
      await updateDoc(doc(db, 'trades', id), { status, updatedAt: serverTimestamp() })
    },
    async deleteTrade(id) {
      await deleteDoc(doc(db, 'trades', id))
    },
    /** The Legends' Council: events for everyone (councilEvents/{day}_{uid}) and blessings (councilBlessings/{day}_{uid}). */
    async councilEvents(now, size = 10) {
      const snap = await getDocs(query(collection(db, 'councilEvents'), where('until', '>', now - 3_600_000), orderBy('until', 'desc'), limit(size)))
      return snap.docs.map((entry) => ({ ...entry.data(), id: entry.id, at: entry.data().at?.toMillis?.() ?? 0 }))
    },
    async createCouncilEvent(id, event) {
      await setDoc(doc(db, 'councilEvents', id), { ...event, at: serverTimestamp() })
    },
    async blessings(uid, size = 10) {
      const snap = await getDocs(query(collection(db, 'councilBlessings'), where('to', '==', uid), limit(size)))
      return snap.docs.map((entry) => ({ ...entry.data(), id: entry.id }))
    },
    async bless(id, blessing) {
      await setDoc(doc(db, 'councilBlessings', id), { ...blessing, at: serverTimestamp() })
    },

    /** The farm contest (contests/{week}/farms|votes): one ❤️ per voter, farm and week. */
    async voteFarm(week, owner, voter, pseudo) {
      const farmRef = doc(db, 'contests', week, 'farms', owner)
      const voteRef = doc(db, 'contests', week, 'votes', `${owner}_${voter}`)
      return runTransaction(db, async (tx) => {
        const [farm, vote] = await Promise.all([tx.get(farmRef), tx.get(voteRef)])
        if (vote.exists()) return farm.data()?.votes ?? 0
        const votes = (farm.data()?.votes ?? 0) + 1
        tx.set(voteRef, { owner, voter })
        tx.set(farmRef, { votes, last: voter, pseudo })
        return votes
      })
    },
    async farmVotes(week, owner, voter) {
      const [farm, vote] = await Promise.all([
        getDoc(doc(db, 'contests', week, 'farms', owner)),
        voter ? getDoc(doc(db, 'contests', week, 'votes', `${owner}_${voter}`)) : Promise.resolve(null),
      ])
      return { votes: farm.data()?.votes ?? 0, voted: Boolean(vote?.exists()) }
    },
    async contestTop(week, size = 10) {
      const snap = await getDocs(query(collection(db, 'contests', week, 'farms'), orderBy('votes', 'desc'), limit(size)))
      return snap.docs.map((entry) => ({ uid: entry.id, pseudo: entry.data().pseudo, votes: entry.data().votes }))
    },
    async joinLegends(uid, entry) {
      const ref = doc(db, 'legends', uid)
      if ((await getDoc(ref)).exists()) return
      await setDoc(ref, { ...entry, at: serverTimestamp() })
    },
    /** La pilule rouge: the whole save, kept before the coop starts again (read by the admin only). */
    async backupSave(uid, save, reason) {
      await setDoc(doc(db, 'backups', uid), { save, reason, at: serverTimestamp() })
    },
    /** La pilule: a wand holder's creation, sent once; Théo accepts or refuses it. */
    async submitCreation(uid, entry) {
      await setDoc(doc(db, 'creations', uid), { ...entry, status: 'pending', at: serverTimestamp() })
    },
    async myCreation(uid) {
      const snap = await getDoc(doc(db, 'creations', uid))
      return snap.exists() ? { ...snap.data(), uid, at: snap.data().at?.toMillis?.() ?? 0 } : null
    },
    async creations(size = 100) {
      const snap = await getDocs(query(collection(db, 'creations'), orderBy('at', 'desc'), limit(size)))
      return snap.docs.map((entry) => ({ ...entry.data(), uid: entry.id, at: entry.data().at?.toMillis?.() ?? 0 }))
    },
    async setCreationStatus(uid, status) {
      await updateDoc(doc(db, 'creations', uid), { status })
    },
    /** L'Apothéose: the Firmament (apex/{uid}), written once by the player. */
    async joinApex(uid, entry) {
      const ref = doc(db, 'apex', uid)
      if ((await getDoc(ref)).exists()) return
      await setDoc(ref, { ...entry, at: serverTimestamp() })
    },
    async apexList(size = 50) {
      const snap = await getDocs(query(collection(db, 'apex'), orderBy('at', 'asc'), limit(size)))
      return snap.docs.map((entry) => ({ ...entry.data(), uid: entry.id, at: entry.data().at?.toMillis?.() ?? 0 }))
    },
    async legends(size = 100) {
      const snap = await getDocs(query(collection(db, 'legends'), orderBy('at', 'asc'), limit(size)))
      return snap.docs.map((entry) => ({ ...entry.data(), uid: entry.id, at: entry.data().at?.toMillis?.() ?? 0 }))
    },
    async pseudoOwner(name) {
      const snap = await getDoc(pseudoRef(String(name).trim()))
      return snap.exists() ? { uid: snap.data().uid, pseudo: snap.data().pseudo } : null
    },
    async createHenGift(id, gift) {
      await setDoc(doc(db, 'henGifts', id), { ...gift, claimed: false, createdAt: serverTimestamp() })
    },
    async henGiftsTo(uid) {
      const snap = await getDocs(query(collection(db, 'henGifts'), where('to', '==', uid), limit(50)))
      return snap.docs.map((entry) => ({ ...entry.data(), id: entry.id, createdAt: entry.data().createdAt?.toMillis?.() ?? 0 }))
    },
    async claimHenGift(id) {
      await updateDoc(doc(db, 'henGifts', id), { claimed: true })
    },

    /** The idea box, newest first (public). */
    async suggestions(size = 50) {
      const snap = await getDocs(query(collection(db, 'suggestions'), orderBy('createdAt', 'desc'), limit(size)))
      return snap.docs.map((entry) => {
        const data = entry.data()
        return { ...data, id: entry.id, createdAt: data.createdAt?.toMillis?.() ?? 0 }
      })
    },
    async suggestionExists(id) {
      return (await getDoc(doc(db, 'suggestions', id))).exists()
    },
    async postSuggestion(id, idea) {
      await setDoc(doc(db, 'suggestions', id), { ...idea, createdAt: serverTimestamp() })
    },
    async voteSuggestion(id, uid) {
      await updateDoc(doc(db, 'suggestions', id), { votes: firestoreSdk.arrayUnion(uid) })
    },
    async answerSuggestion(id, { status, reply }) {
      await updateDoc(doc(db, 'suggestions', id), { status, reply })
    },

    async feed(size = 15) {
      return (await getDocs(query(collection(db, 'feed'), orderBy('at', 'desc'), limit(size)))).docs.map((entry) => ({
        ...entry.data(),
        id: entry.id,
      }))
    },

    newDuelId: () => doc(collection(db, 'duels')).id,

    async createDuel(id, duel) {
      await setDoc(doc(db, 'duels', id), duel)
    },

    /** Changes a duel: answer (status, expiresAt) or the player's own score. */
    async updateDuel(id, patch) {
      await updateDoc(doc(db, 'duels', id), patch)
    },

    /** The player's duels, both sides. */
    async duelsOf(uid) {
      const duels = collection(db, 'duels')
      const [sent, received] = await Promise.all([
        getDocs(query(duels, where('from.uid', '==', uid), limit(30))),
        getDocs(query(duels, where('to.uid', '==', uid), limit(30))),
      ])
      return [...sent.docs, ...received.docs].map((entry) => ({ ...entry.data(), id: entry.id }))
    },

    async profileOf(uid) {
      const snap = await getDoc(entryRef(uid))
      return snap.exists() ? { ...snap.data(), uid, updatedAt: undefined } : null
    },

    async seasonEntryOf(season, uid) {
      const snap = await getDoc(seasonRef(season, uid))
      return snap.exists() ? { ...snap.data(), uid } : null
    },

    /** Admin only (firestore.rules): every player's save, with when it was made and last changed, and the pseudos. */
    async adminOverview(max = 2000) {
      const [saves, lines] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(max))),
        getDocs(query(collection(db, 'leaderboard'), limit(max))),
      ])
      const millis = (stamp) => (stamp?.toMillis ? stamp.toMillis() : null)
      return {
        users: saves.docs.map((entry) => {
          const data = entry.data()
          return {
            uid: entry.id,
            rev: data.rev ?? 0,
            createdAt: millis(data.createdAt),
            updatedAt: millis(data.updatedAt),
            save: data.save ?? null,
          }
        }),
        profiles: lines.docs.map((entry) => ({ uid: entry.id, pseudo: entry.data().pseudo ?? null })),
      }
    },

    async seasonRank(season, score) {
      const entries = collection(db, 'seasons', season, 'entries')
      const [above, scored] = await Promise.all([
        getCountFromServer(query(entries, where('score', '>', score))),
        getCountFromServer(query(entries, where('score', '>', 0))),
      ])
      return { rank: above.data().count + 1, total: scored.data().count }
    },
  }
}

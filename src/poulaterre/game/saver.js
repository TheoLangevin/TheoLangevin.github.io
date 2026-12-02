/**
 * Saves the hen's progress without flooding the database: only the latest
 * snapshot is written, never twice the same, never two writes less than
 * `minGap` ms apart (the database rules refuse faster ones), and a failed
 * write is retried a few seconds later. `write(snapshot)` returns a promise.
 */
export function createSaver(write, { minGap = 1200, retry = 5000, now = () => Date.now() } = {}) {
  let saved = ''
  let lastWrite = -Infinity
  let pending = null
  let timer = 0
  let busy = false

  async function flush() {
    timer = 0
    if (busy || !pending) return
    const wait = lastWrite + minGap - now()
    if (wait > 0) {
      timer = setTimeout(flush, wait)
      return
    }
    const snapshot = pending
    pending = null
    const text = JSON.stringify(snapshot)
    if (text === saved) return
    busy = true
    lastWrite = now()
    try {
      await write(snapshot)
      saved = text
    } catch (error) {
      console.error(error)
      pending ??= snapshot
      timer = setTimeout(flush, retry)
    } finally {
      busy = false
    }
    if (pending && !timer) flush()
  }

  return {
    /** Asks for this snapshot to be saved (soon, if a write just happened). */
    save(snapshot) {
      pending = snapshot
      if (!timer) flush()
    },
    /** What is already on the account, so it is not written again. */
    alreadySaved(snapshot) {
      saved = JSON.stringify(snapshot)
    },
  }
}

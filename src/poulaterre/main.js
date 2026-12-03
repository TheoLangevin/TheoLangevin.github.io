import { createFirebaseBackend } from './backend/firebaseBackend.js'
import { createMemoryBackend, fakePresence } from './backend/memoryBackend.js'
import { createApp } from './ui/app.js'

/**
 * Poulaterre, the hen MMORPG (step 1: sign in and hatch your hen).
 * On a local server, `?demo` plays on an in-memory backend: no network, no account.
 */
const local = ['localhost', '127.0.0.1'].includes(globalThis.location.hostname)
const demo = local && new URLSearchParams(globalThis.location.search).has('demo')
const backend = demo ? createMemoryBackend() : createFirebaseBackend()
// Local demo only: a way for automated play tests to bring other hens into a zone.
if (demo) globalThis.__poulaterreFake = fakePresence

createApp(document.getElementById('app'), backend).start()

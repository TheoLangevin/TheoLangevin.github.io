import { useCallback, useEffect, useState } from 'react'

/**
 * The app's screens, by the hash that opens them (#boutique...). The home
 * screen (`accueil`) has no hash. `profil` opens from the avatar, `admin`
 * from the profile.
 */
export const ROUTES = Object.freeze(['accueil', 'jouer', 'poulailler', 'boutique', 'classement', 'profil', 'admin', 'idees', 'noel', 'defense', 'park'])

const read = () => {
  const hash = location.hash.slice(1)
  return ROUTES.includes(hash) ? hash : 'accueil'
}

/**
 * The open screen, kept in the URL hash so the browser's back button and a
 * shared link work. Returns [route, go].
 */
export function useRoute() {
  const [route, setRoute] = useState(read)

  useEffect(() => {
    const onChange = () => setRoute(read())
    window.addEventListener('hashchange', onChange)
    window.addEventListener('popstate', onChange)
    return () => {
      window.removeEventListener('hashchange', onChange)
      window.removeEventListener('popstate', onChange)
    }
  }, [])

  const go = useCallback((next) => {
    if (next === read()) return
    if (next === 'accueil') history.pushState(null, '', location.pathname + location.search)
    else location.hash = next
    setRoute(next)
  }, [])

  return [route, go]
}

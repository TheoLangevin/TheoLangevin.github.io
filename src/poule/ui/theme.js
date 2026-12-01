/** The colour theme picked in Profil: 'auto' follows the phone, or 'light' / 'dark'. Kept on this device. */
const KEY = 'poule-theme'
export const THEMES = Object.freeze([
  { id: 'auto', label: 'Auto' },
  { id: 'light', label: 'Clair' },
  { id: 'dark', label: 'Sombre' },
])

export function storedTheme() {
  try {
    const value = localStorage.getItem(KEY)
    return THEMES.some((t) => t.id === value) ? value : 'auto'
  } catch {
    return 'auto'
  }
}

export function applyTheme(theme) {
  const root = document.documentElement
  if (theme === 'auto') delete root.dataset.theme
  else root.dataset.theme = theme
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // Private mode: the choice lasts until the page closes.
  }
}

import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'

export const LIGHT_QUERY = '(prefers-color-scheme: light)'
export const THEME_KEY = 'theme'

const listeners = new Set<() => void>()
/** Choix de la visite en cours, quand le navigateur refuse de l'enregistrer (navigation privée…). */
let unsaved: Theme | null = null

function readChoice() {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Stockage interdit : seul `unsaved` compte.
  }
  return unsaved
}

/** Choix de la personne ; à défaut, réglage de son appareil. */
const getTheme = (): Theme => readChoice() ?? (window.matchMedia(LIGHT_QUERY).matches ? 'light' : 'dark')

function setTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme)
    unsaved = null
  } catch {
    unsaved = theme
  }
  for (const listener of listeners) listener()
}

function subscribe(onChange: () => void) {
  const query = window.matchMedia(LIGHT_QUERY)
  listeners.add(onChange)
  query.addEventListener('change', onChange)
  // Choix fait dans un autre onglet.
  window.addEventListener('storage', onChange)
  return () => {
    listeners.delete(onChange)
    query.removeEventListener('change', onChange)
    window.removeEventListener('storage', onChange)
  }
}

/** Thème clair ou sombre, et de quoi en changer. */
export function useTheme() {
  return [useSyncExternalStore(subscribe, getTheme), setTheme] as const
}

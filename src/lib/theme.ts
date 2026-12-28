export type Theme = 'light' | 'dark'

export const LIGHT_QUERY = '(prefers-color-scheme: light)'
export const THEME_KEY = 'theme'

/** Barre du navigateur sur téléphone : mêmes valeurs que `black` et `cream` dans tokens.css. */
const BAR_COLORS: Record<Theme, string> = { light: '#F1EDE3', dark: '#0A0A0A' }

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
export const getTheme = (): Theme => readChoice() ?? (window.matchMedia(LIGHT_QUERY).matches ? 'light' : 'dark')

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme)
    unsaved = null
  } catch {
    unsaved = theme
  }
  for (const listener of listeners) listener()
}

export function subscribeToTheme(onChange: () => void) {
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

/**
 * Garde le document au thème choisi : fond de page, barre de défilement, barre du navigateur.
 * Le script d'index.html fait de même avant le premier affichage, pour éviter un éclair noir.
 */
export function syncDocumentTheme() {
  const apply = () => {
    const theme = getTheme()
    document.documentElement.dataset.mode = theme
    document.head.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLORS[theme])
  }
  apply()
  return subscribeToTheme(apply)
}

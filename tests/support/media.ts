import { beforeEach } from 'vitest'

/* `matchMedia`, absent de jsdom. Posé dès l'import : GSAP le lit à son chargement. */

const queries = new Map<string, { matches: boolean; listeners: Set<() => void> }>()

function getQuery(query: string) {
  const entry = queries.get(query) ?? { matches: false, listeners: new Set() }
  queries.set(query, entry)
  return entry
}

/** Change la réponse à une media query, comme un réglage du système ou une fenêtre agrandie. */
export function setMedia(query: string, matches: boolean) {
  const entry = getQuery(query)
  entry.matches = matches
  for (const listener of entry.listeners) listener()
}

Object.assign(window, {
  matchMedia: (query: string) => {
    const entry = getQuery(query)
    return {
      get matches() {
        return entry.matches
      },
      addEventListener: (_: string, listener: () => void) => entry.listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => entry.listeners.delete(listener),
      addListener: () => {},
      removeListener: () => {},
    }
  },
})

beforeEach(() => {
  for (const entry of queries.values()) entry.matches = false
})

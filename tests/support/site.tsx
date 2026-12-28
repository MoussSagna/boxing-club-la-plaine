import { readFileSync } from 'node:fs'
import { render, screen, waitFor } from '@testing-library/react'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, expect, vi } from 'vitest'
import './browser'

/* Le site entier dans jsdom : le vrai routeur, le vrai `<head>` d'index.html. */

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

// Absents de jsdom. Posés dès l'import : GSAP lit `matchMedia` à son chargement.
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
  scrollTo: () => {},
  ResizeObserver: class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
})
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true
}
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  if (!this.open) return
  this.open = false
  this.dispatchEvent(new Event('close'))
}

const HEAD = /<head>([\s\S]*)<\/head>/.exec(readFileSync('index.html', 'utf8'))![1]!

beforeEach(() => {
  for (const entry of queries.values()) entry.matches = false
  document.head.innerHTML = HEAD
})

export const { router } = await import('@/router')
const { gsap } = await import('@/lib/gsap')

/** Ouvre une adresse du site, et attend que la page soit là. */
export async function visit(path: string) {
  // Animations quasi immédiates : c'est leur résultat qui est vérifié.
  gsap.globalTimeline.timeScale(50)
  await router.navigate(path)
  render(<RouterProvider router={router} />)
  await waitFor(() => expect(screen.getByRole('heading', { level: 1, hidden: true })).toBeTruthy())
}

export const getPath = () => router.state.location.pathname

/** Erreurs de React et du navigateur pendant le test. */
export const watchErrors = () => vi.spyOn(console, 'error').mockImplementation(() => {})

import { readFileSync } from 'node:fs'
import { render, screen, waitFor } from '@testing-library/react'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, expect, vi } from 'vitest'
import './browser'

export { setMedia } from './media'

/* Le site entier dans jsdom : le vrai routeur, le vrai `<head>` d'index.html. */

// Absents de jsdom.
Object.assign(window, {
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

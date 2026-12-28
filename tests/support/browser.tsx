import { cleanup, configure, render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, vi } from 'vitest'
import { ROUTES } from '@/data/navigation'
import { AdminPage } from '@/pages/AdminPage'
import { ConnexionPage } from '@/pages/ConnexionPage'
import { EspacePage } from '@/pages/EspacePage'

/*
 * Affiche les pages comme dans le navigateur. Leurs appels à `/api/…` arrivent aux vraies fonctions
 * de `api/`, sans réseau : le test traverse la page, l'API et la base.
 */

type Module = Record<string, (request: Request) => Promise<Response>>

const SITE = 'https://club.test'
const API = import.meta.glob<Module>(['../../api/**/*.ts', '!../../api/_lib/**'])

/** Cookies gardés par le navigateur. Un test peut en ajouter, ou les vider. */
export const cookies = new Map<string, string>()

export function setCookie(value: string) {
  const [name = '', ...rest] = (value.split(';')[0] ?? '').split('=')
  cookies.set(name, rest.join('='))
}

async function fetchApi(path: string, { method = 'GET', headers, body }: RequestInit = {}) {
  const url = new URL(path, SITE)
  const module = await API[`../..${url.pathname}.ts`]!()
  const cookie = [...cookies].map(([name, value]) => `${name}=${value}`).join('; ')
  const response = await module[method]!(
    new Request(url, { method, body, headers: { ...(headers as object), host: url.host, origin: SITE, cookie } }),
  )
  const created = response.headers.get('set-cookie')
  if (created) setCookie(created)
  return response
}

/** Remplaçable le temps d'un test, pour simuler une panne : `api.mockRejectedValueOnce(…)`. */
export const api = vi.fn(fetchApi)

// Le premier appel d'un fichier attend le démarrage de la base.
configure({ asyncUtilTimeout: 5000 })

// jsdom ne fait pas de mise en page.
Element.prototype.scrollIntoView = () => {}

beforeEach(() => {
  cookies.clear()
  api.mockReset()
  api.mockImplementation(fetchApi)
  vi.stubGlobal('fetch', api)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** Fixe la date du jour ; les délais continuent de s'écouler. À appeler avant d'ouvrir une session. */
export function setToday(date: string) {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(date) })
}

/** Ouvre une adresse du site. */
export function openPage(path: string) {
  const router = createMemoryRouter(
    [
      { path: ROUTES.connexion, Component: ConnexionPage },
      { path: `${ROUTES.espace}/:section?`, Component: EspacePage },
      { path: `${ROUTES.admin}/:section?`, Component: AdminPage },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
  return { user: userEvent.setup(), getPath: () => router.state.location.pathname + router.state.location.hash }
}

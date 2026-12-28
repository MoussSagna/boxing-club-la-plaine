import { Blob as NodeBlob, File as NodeFile } from 'node:buffer'
import { cleanup, configure, render } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeAll, beforeEach, vi } from 'vitest'
import { ROUTES } from '@/data/navigation'
import { AdminPage } from '@/pages/AdminPage'
import { ConnexionPage } from '@/pages/ConnexionPage'
import { EspacePage } from '@/pages/EspacePage'
import './media'
import { sql } from './postgres'

/*
 * Affiche les pages comme dans le navigateur. Leurs appels à `/api/…` arrivent aux vraies fonctions
 * de `api/`, sans réseau : le test traverse la page, l'API et la base.
 */

type Module = Record<string, (request: Request) => Promise<Response>>

const SITE = 'https://club.test'
const API = import.meta.glob<Module>(['../../api/**/*.ts', '!../../api/_lib/**'])

const PageFormData = globalThis.FormData

/** Choisit un fichier dans un champ : un PDF, ou une photo si le champ en attend une. */
export async function chooseFile(user: UserEvent, input: HTMLElement, content: string) {
  const isPhoto = input.getAttribute('accept')?.includes('image/')
  await user.upload(input, new File([content], isPhoto ? 'photo.jpg' : 'document.pdf', { type: isPhoto ? 'image/jpeg' : '' }))
  // jsdom ignore le fichier choisi ainsi : il croit le champ vide, et ne le met pas dans FormData.
  input.removeAttribute('required')
}
Object.assign(globalThis, {
  FormData: class extends PageFormData {
    constructor(form?: HTMLFormElement) {
      super(form)
      for (const { name, files } of form?.querySelectorAll<HTMLInputElement>('input[type=file]') ?? []) {
        if (files?.[0]) this.set(name, files[0])
      }
    }
  },
})

// Les fonctions de `api/` attendent les fichiers de Node, pas ceux de jsdom.
const NODE_FILES = { Blob: NodeBlob, File: NodeFile }
const PAGE_FILES = { Blob: globalThis.Blob, File: globalThis.File }

/** Passe un formulaire de jsdom à Node. */
async function toNodeForm(form: FormData) {
  const copy = await new Response('', { headers: { 'content-type': 'application/x-www-form-urlencoded' } }).formData()
  for (const [name, value] of form) {
    if (typeof value === 'string') copy.set(name, value)
    else copy.set(name, new NodeFile([Buffer.from(await value.arrayBuffer())], value.name) as unknown as File)
  }
  return copy
}

/** Cookies gardés par le navigateur. Un test peut en ajouter, ou les vider. */
export const cookies = new Map<string, string>()

export function setCookie(value: string) {
  const [name = '', ...rest] = (value.split(';')[0] ?? '').split('=')
  cookies.set(name, rest.join('='))
}

async function fetchApi(path: string, { method = 'GET', headers, body }: RequestInit = {}) {
  const url = new URL(path, SITE)
  if (body instanceof FormData) {
    body = await toNodeForm(body)
    Object.assign(globalThis, NODE_FILES)
  }
  const module = await API[`../..${url.pathname}.ts`]!()
  const cookie = [...cookies].map(([name, value]) => `${name}=${value}`).join('; ')
  const response = await module[method]!(
    new Request(url, { method, body, headers: { ...(headers as object), host: url.host, origin: SITE, cookie } }),
  ).finally(() => Object.assign(globalThis, PAGE_FILES))
  const created = response.headers.get('set-cookie')
  if (created) setCookie(created)
  return response
}

/** Remplaçable le temps d'un test, pour simuler une panne : `api.mockRejectedValueOnce(…)`. */
export const api = vi.fn(fetchApi)

configure({ asyncUtilTimeout: 5000 })

// La base et les fonctions démarrent avant le premier test : sur une machine lente, cela prend
// plus de temps que l'attente d'un affichage.
beforeAll(async () => {
  await Promise.all([sql('select 1'), ...Object.values(API).map((load) => load())])
}, 60_000)

// jsdom ne fait pas de mise en page.
Element.prototype.scrollIntoView = () => {}

beforeEach(() => {
  cookies.clear()
  localStorage.clear()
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

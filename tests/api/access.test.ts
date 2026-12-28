import { afterEach, describe, expect, it, vi } from 'vitest'
import * as account from '../../api/account'
import * as documents from '../../api/admin/documents'
import * as file from '../../api/admin/file'
import * as members from '../../api/admin/members'
import * as planning from '../../api/admin/planning'
import * as posts from '../../api/admin/posts'
import * as session from '../../api/admin/session'
import * as password from '../../api/password'
import * as space from '../../api/space'
import { createConnectedMember } from '../support/members'
import { Pool } from '../support/postgres'
import { call, openAdminSession } from '../support/request'

type Handler = (request: Request) => Promise<Response>
type Endpoint = [path: string, method: string, handler: Handler]

const list = (path: string, module: Record<string, Handler>): Endpoint[] =>
  Object.entries(module).map(([method, handler]) => [path, method, handler])

// Une nouvelle méthode dans l'un de ces fichiers est vérifiée sans rien ajouter ici.
const OFFICE = [
  ...list('admin/members', members),
  ...list('admin/planning?from=2026-12-28&to=2027-01-03', planning),
  ...list('admin/posts', posts),
  ...list('admin/documents', documents),
  ...list('admin/file?id=x', file),
]
const CHANGES = [
  ...OFFICE,
  ...list('admin/session', session),
  ...list('account', account),
  ...list('password', password),
].filter(([, method]) => method !== 'GET')

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('pages du bureau', () => {
  it.each(OFFICE)('%s %s demande le mot de passe du bureau', async (path, method, handler) => {
    expect((await call(handler, path, { method })).status).toBe(401)
  })

  it.each(OFFICE)('%s %s refuse un adhérent connecté', async (path, method, handler) => {
    const { cookie } = await createConnectedMember(await openAdminSession())
    expect((await call(handler, path, { method, cookie })).status).toBe(401)
  })
})

it.each(CHANGES)('%s %s refuse une demande venue d’un autre site', async (path, method, handler) => {
  const cookie = await openAdminSession()
  expect((await call(handler, path, { method, cookie, body: {}, origin: 'https://autre.test' })).status).toBe(403)
})

describe('espace adhérent', () => {
  it('demande une connexion, et le mot de passe du bureau n’en est pas une', async () => {
    expect((await call(space.GET, 'space')).status).toBe(401)
    expect((await call(space.GET, 'space?from=2026-12-28&to=2027-01-03')).status).toBe(401)
    expect((await call(space.GET, 'space', { cookie: await openAdminSession() })).status).toBe(401)
  })

  it('ne montre que les personnes de son compte', async () => {
    const admin = await openAdminSession()
    const camille = await createConnectedMember(admin)
    const yanis = await createConnectedMember(admin, { firstName: 'Yanis', email: 'yanis@exemple.fr' })

    const seen = async (cookie: string) =>
      (await call(space.GET, 'space', { cookie })).data.members.map(({ firstName }: { firstName: string }) => firstName)
    expect(await seen(camille.cookie)).toEqual(['Camille'])
    expect(await seen(yanis.cookie)).toEqual(['Yanis'])
  })
})

describe('mot de passe du bureau', () => {
  const signIn = (value: unknown) => call(session.POST, 'admin/session', { method: 'POST', body: { password: value } })
  const isConnected = async (cookie: string) => (await call(session.GET, 'admin/session', { cookie })).data.connected

  it('ouvre une session avec le bon mot de passe seulement', async () => {
    expect((await signIn('mauvais')).status).toBe(401)
    expect((await signIn(undefined)).status).toBe(401)
    const { status, cookie, headers } = await signIn(process.env.ADMIN_PASSWORD)
    expect(status).toBe(200)
    expect(headers.get('set-cookie')).toMatch(/HttpOnly; SameSite=Strict/)
    expect(await isConnected(cookie)).toBe(true)
  })

  it('refuse un cookie dont la date a été prolongée', async () => {
    const [name, value = ''] = (await openAdminSession()).split('=')
    const [expires, signature] = value.split('.')
    expect(await isConnected(`${name}=${Number(expires) + 1000}.${signature}`)).toBe(false)
  })

  it('déconnecte au bout de sept jours, ou quand le mot de passe change', async () => {
    const cookie = await openAdminSession()
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 8 * 24 * 60 * 60 * 1000 })
    expect(await isConnected(cookie)).toBe(false)
    vi.useRealTimers()
    vi.stubEnv('ADMIN_PASSWORD', 'un-autre-mot-de-passe')
    expect(await isConnected(cookie)).toBe(false)
  })

  it('reste fermé si le mot de passe configuré est trop court', async () => {
    vi.stubEnv('ADMIN_PASSWORD', 'court')
    expect((await signIn('court')).status).toBe(503)
  })
})

describe('sur Vercel', () => {
  it('ne confie les cookies qu’à une connexion chiffrée', async () => {
    const { cookie } = await createConnectedMember(await openAdminSession())
    vi.stubEnv('VERCEL', '1')
    for (const [path, handler, connected] of [
      ['account', account.DELETE, cookie],
      ['admin/session', session.DELETE, ''],
    ] as const) {
      const { headers } = await call(handler, path, { method: 'DELETE', cookie: connected })
      expect(headers.get('set-cookie')).toMatch(/; Secure$/)
    }
  })

  it('explique quelle variable manque quand la base n’est pas configurée', async () => {
    vi.stubEnv('DATABASE_URL', '')
    const { status, data } = await call(account.POST, 'account', { method: 'POST', body: { email: 'a@b.fr', password: 'x' } })
    expect([status, data.error]).toEqual([503, expect.stringContaining('DATABASE_URL')])
    expect((await call(account.GET, 'account', { cookie: 'bcp-compte=x' })).data.account).toBeNull()
  })

  it('ne montre jamais le détail d’une panne', async () => {
    vi.spyOn(Pool.prototype, 'query').mockRejectedValue(new Error('connexion refusée à postgres://secret'))
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { status, data } = await call(account.GET, 'account', { cookie: 'bcp-compte=x' })
    expect([status, data]).toEqual([500, { error: 'Le service ne répond pas. Réessayez dans un instant.' }])
    expect(log).toHaveBeenCalledOnce()
  })
})

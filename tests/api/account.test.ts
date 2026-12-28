import { beforeEach, describe, expect, it } from 'vitest'
import { DELETE, GET, POST } from '../../api/account'
import { POST as adminPost } from '../../api/admin/members'
import { POST as passwordPost } from '../../api/password'
import { createConnectedMember, createMember, PASSWORD, PERSON } from '../support/members'
import { sql } from '../support/postgres'
import { call, openAdminSession } from '../support/request'

const signIn = (email: unknown, password: unknown) => call(POST, 'account', { method: 'POST', body: { email, password } })
const choosePassword = (token: unknown, password: unknown) =>
  call(passwordPost, 'password', { method: 'POST', body: { token, password } })
const getAccount = async (cookie: string) => (await call(GET, 'account', { cookie })).data.account

let admin: string
beforeEach(async () => {
  admin = await openAdminSession()
})

describe('connexion', () => {
  it('accepte le bon mot de passe, sans tenir compte des majuscules de l’adresse', async () => {
    await createConnectedMember(admin)
    const { status, cookie, headers } = await signIn(' Camille@Exemple.fr ', PASSWORD)
    expect(status).toBe(200)
    expect(headers.get('set-cookie')).toMatch(/HttpOnly; SameSite=Strict/)
    expect(await getAccount(cookie)).toEqual({ email: PERSON.email })
  })

  it('répond pareil pour un mauvais mot de passe et un compte inconnu', async () => {
    await createConnectedMember(admin)
    const wrong = await signIn(PERSON.email, 'mauvais mot de passe')
    const unknown = await signIn('inconnu@exemple.fr', PASSWORD)
    expect(wrong.status).toBe(401)
    expect([unknown.status, unknown.data]).toEqual([wrong.status, wrong.data])
  })

  it('refuse un compte dont le mot de passe n’est pas encore choisi', async () => {
    await createMember(admin)
    expect((await signIn(PERSON.email, PASSWORD)).status).toBe(401)
  })

  it.each([['', PASSWORD], [PERSON.email, ''], [undefined, undefined], [{}, []]])(
    'refuse une saisie incomplète (%j, %j)',
    async (email, password) => {
      expect((await signIn(email, password)).status).toBe(400)
    },
  )

  it('bloque après dix essais, même avec le bon mot de passe, puis rouvre un quart d’heure plus tard', async () => {
    await createConnectedMember(admin)
    const attempts = await Promise.all(Array.from({ length: 12 }, () => signIn(PERSON.email, 'mauvais')))
    expect(attempts.filter(({ status }) => status === 401)).toHaveLength(10)
    expect(attempts.filter(({ status }) => status === 429)).toHaveLength(2)
    expect((await signIn(PERSON.email, PASSWORD)).status).toBe(429)

    await sql(`update login_attempts set started_at = now() - interval '16 minutes'`)
    expect((await signIn(PERSON.email, PASSWORD)).status).toBe(200)
  })

  it('oublie les essais ratés après une connexion réussie', async () => {
    await createConnectedMember(admin)
    await signIn(PERSON.email, 'mauvais')
    await signIn(PERSON.email, PASSWORD)
    expect(await sql('select * from login_attempts')).toEqual([])
  })

  it('ne garde ni mot de passe ni jeton lisibles dans la base', async () => {
    const { cookie } = await createConnectedMember(admin)
    const stored = JSON.stringify([await sql('select * from accounts'), await sql('select * from sessions')])
    expect(stored).not.toContain(PASSWORD)
    expect(stored).not.toContain(cookie.split('=')[1])
  })

  it('se ferme à la déconnexion et à l’expiration', async () => {
    const { cookie } = await createConnectedMember(admin)
    await call(DELETE, 'account', { method: 'DELETE', cookie })
    expect(await getAccount(cookie)).toBeNull()

    const again = await signIn(PERSON.email, PASSWORD)
    await sql(`update sessions set expires_at = now() - interval '1 second'`)
    expect(await getAccount(again.cookie)).toBeNull()
  })
})

describe('lien d’accès', () => {
  it('sert une seule fois', async () => {
    const { token } = await createMember(admin)
    expect((await choosePassword(token, PASSWORD)).status).toBe(200)
    expect((await choosePassword(token, 'un autre mot de passe')).status).toBe(410)
    expect((await signIn(PERSON.email, PASSWORD)).status).toBe(200)
  })

  it('expire', async () => {
    const { token } = await createMember(admin)
    await sql(`update access_links set expires_at = now() - interval '1 second'`)
    expect((await choosePassword(token, PASSWORD)).status).toBe(410)
  })

  it('est remplacé par le suivant, qui déconnecte les autres appareils', async () => {
    const { id, cookie } = await createConnectedMember(admin)
    const createLink = async () =>
      (await call(adminPost, 'admin/members', { method: 'POST', cookie: admin, body: { linkFor: id } })).data.token
    const first = await createLink()
    const second = await createLink()
    expect((await choosePassword(first, PASSWORD)).status).toBe(410)
    expect(await getAccount(cookie)).not.toBeNull()
    expect((await choosePassword(second, 'un nouveau mot de passe')).status).toBe(200)
    expect(await getAccount(cookie)).toBeNull()
  })

  it('refuse un mot de passe de moins de dix caractères, sans perdre le lien', async () => {
    const { token } = await createMember(admin)
    expect((await choosePassword(token, '123456789')).status).toBe(400)
    expect((await choosePassword(token, '1234567890')).status).toBe(200)
  })
})

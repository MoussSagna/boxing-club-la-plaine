import { expect } from 'vitest'
import { POST as addMember } from '../../api/admin/members'
import { POST as choosePassword } from '../../api/password'
import { call } from './request'

export const SEASON = '2026-2027'
export const PASSWORD = 'une phrase assez longue'

export const PERSON = {
  firstName: 'Camille',
  lastName: 'Exemple',
  email: 'camille@exemple.fr',
  formula: 'bea',
  season: SEASON,
}

type Person = Partial<typeof PERSON>

/** Le bureau ajoute une personne. Renvoie son identifiant et le jeton de son lien d'accès. */
export async function createMember(admin: string, person: Person = {}) {
  const input = { ...PERSON, ...person }
  const { status, data } = await call(addMember, 'admin/members', { method: 'POST', cookie: admin, body: input })
  expect(status).toBe(200)
  const member = (data.members as (Person & { id: string })[]).find(
    ({ firstName, email }) => firstName === input.firstName && email === input.email,
  )
  return { id: member!.id, token: data.token as string | null }
}

/** Le bureau ajoute une personne, qui choisit son mot de passe : renvoie aussi son cookie. */
export async function createConnectedMember(admin: string, person: Person = {}) {
  const { id, token } = await createMember(admin, person)
  const { status, cookie } = await call(choosePassword, 'password', {
    method: 'POST',
    body: { token, password: PASSWORD },
  })
  expect(status).toBe(200)
  return { id, cookie }
}

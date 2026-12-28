import { beforeEach, describe, expect, it } from 'vitest'
import { GET as getAccount } from '../../api/account'
import { DELETE, GET, PATCH, POST, PUT } from '../../api/admin/members'
import { GET as getSpace } from '../../api/space'
import type { AdminMember } from '@/types'
import { createConnectedMember, createMember, PERSON, SEASON } from '../support/members'
import { sql } from '../support/postgres'
import { call, openAdminSession } from '../support/request'

let admin: string
beforeEach(async () => {
  admin = await openAdminSession()
})

const add = (body: unknown) => call(POST, 'admin/members', { method: 'POST', cookie: admin, body })
const update = (body: unknown) => call(PATCH, 'admin/members', { method: 'PATCH', cookie: admin, body })
const save = (body: unknown) => call(PUT, 'admin/members', { method: 'PUT', cookie: admin, body })
const remove = (id: string) => call(DELETE, `admin/members?id=${id}`, { method: 'DELETE', cookie: admin })
const readMembers = async () => (await call(GET, 'admin/members', { cookie: admin })).data.members as AdminMember[]
const countAccounts = async () => (await sql('select 1 from accounts')).length

describe('ajout', () => {
  it('inscrit la personne pour la saison et donne un lien d’accès', async () => {
    const { token } = await createMember(admin)
    expect(token).toEqual(expect.any(String))
    expect(await readMembers()).toMatchObject([
      {
        firstName: 'Camille',
        email: PERSON.email,
        access: 'pending',
        registrations: [
          { season: SEASON, formula: 'bea', amountCents: 36_000, licenceValidated: false, payments: [] },
        ],
      },
    ])
  })

  it('laisse le montant vide pour les jeunes, dont le tarif n’est pas connu', async () => {
    await createMember(admin, { formula: '6-11' })
    expect((await readMembers())[0]?.registrations[0]?.amountCents).toBeNull()
  })

  it('réunit une famille sur un seul compte, avec un seul lien', async () => {
    await createMember(admin)
    expect((await createMember(admin, { firstName: 'Noah' })).token).toBeNull()
    expect(await countAccounts()).toBe(1)
  })

  it('refuse un doublon, même écrit autrement', async () => {
    await createMember(admin)
    expect((await add({ ...PERSON, firstName: 'CAMILLE ' })).status).toBe(409)
    expect(await readMembers()).toHaveLength(1)
  })

  it.each([
    { firstName: ' ' },
    { lastName: 'x'.repeat(81) },
    { email: 'camille' },
    { formula: 'or' },
    { formula: 'toString' },
    { season: '2026-2028' },
  ])('refuse %j', async (wrong) => {
    expect((await add({ ...PERSON, ...wrong })).status).toBe(400)
    expect(await countAccounts()).toBe(0)
  })
})

describe('modification', () => {
  it('corrige l’adresse d’une personne seule sans la déconnecter', async () => {
    const { id, cookie } = await createConnectedMember(admin)
    const { data } = await update({ ...PERSON, id, email: 'nouvelle@exemple.fr' })
    expect(data.token).toBeNull()
    expect((await call(getAccount, 'account', { cookie })).data.account).toEqual({ email: 'nouvelle@exemple.fr' })
  })

  it('sépare un membre de la famille, qui ne voit plus que son dossier', async () => {
    const parent = await createConnectedMember(admin)
    const { id } = await createMember(admin, { firstName: 'Noah' })
    const { data } = await update({ ...PERSON, id, firstName: 'Noah', email: 'noah@exemple.fr' })
    expect(data.token).toEqual(expect.any(String))
    const { data: space } = await call(getSpace, 'space', { cookie: parent.cookie })
    expect(space.members).toMatchObject([{ firstName: 'Camille' }])
  })

  it('garde la licence, le montant et les versements quand la formule change', async () => {
    const { id } = await createMember(admin)
    const file = { licenceNumber: 'A1', licenceValidated: true, amountCents: 30_000, payments: [{ amountCents: 10_000, paidOn: '2026-09-15' }] }
    await save({ id, season: SEASON, ...file })
    await update({ ...PERSON, id, formula: 'ba' })
    expect((await readMembers())[0]?.registrations).toEqual([{ season: SEASON, formula: 'ba', ...file }])
  })
})

describe('licence et paiement', () => {
  const PAYMENTS = [
    { amountCents: 12_000, paidOn: '2026-09-15' },
    { amountCents: 24_000, paidOn: '2026-10-15' },
  ]
  const FILE = { season: SEASON, licenceNumber: ' 12345 ', licenceValidated: true, amountCents: 36_000, payments: PAYMENTS }
  const pay = (change: object) => ({ payments: [{ ...PAYMENTS[0], ...change }] })

  it('s’enregistrent et s’affichent dans l’espace de l’adhérent', async () => {
    const { id, cookie } = await createConnectedMember(admin)
    expect((await save({ id, ...FILE })).status).toBe(200)
    const { data } = await call(getSpace, 'space', { cookie })
    expect(data.members[0].registrations).toEqual([{ ...FILE, formula: 'bea', licenceNumber: '12345' }])
  })

  it('peuvent être annulés', async () => {
    const { id } = await createMember(admin)
    await save({ id, ...FILE })
    await save({ id, ...FILE, licenceNumber: '', licenceValidated: false, payments: [] })
    expect((await readMembers())[0]?.registrations[0]).toMatchObject({
      licenceNumber: null,
      licenceValidated: false,
      payments: [],
    })
  })

  it('range les versements par date et accepte un montant pas encore connu', async () => {
    const { id } = await createMember(admin)
    await save({ id, ...FILE, amountCents: null, payments: PAYMENTS.toReversed() })
    expect((await readMembers())[0]?.registrations[0]).toMatchObject({ amountCents: null, payments: PAYMENTS })
  })

  it('disparaissent avec la personne', async () => {
    const { id } = await createMember(admin)
    await save({ id, ...FILE })
    expect(await sql('select * from payments')).toHaveLength(2)
    await remove(id)
    expect(await sql('select * from payments')).toEqual([])
  })

  it('ne concernent que la personne et la saison choisies', async () => {
    const { id } = await createMember(admin)
    await createMember(admin, { firstName: 'Noah' })
    await update({ ...PERSON, id, season: '2025-2026' })
    await save({ id, ...FILE })
    const paid = (await readMembers()).flatMap(({ firstName, registrations }) =>
      registrations.filter(({ payments }) => payments.length).map(({ season }) => [firstName, season]),
    )
    expect(paid).toEqual([['Camille', SEASON]])
  })

  it.each([
    { amountCents: -1 },
    { amountCents: 10.5 },
    { amountCents: 1_000_001 },
    { amountCents: '360' },
    { amountCents: 35_999 },
    { payments: undefined },
    { payments: [null] },
    pay({ amountCents: 0 }),
    pay({ amountCents: 10.5 }),
    pay({ amountCents: '120' }),
    pay({ paidOn: '2099-01-01' }),
    pay({ paidOn: '2026-02-31' }),
    { licenceValidated: 'oui' },
    { licenceNumber: 'x'.repeat(41) },
  ])('refuse %j', async (wrong) => {
    const { id } = await createMember(admin)
    expect((await save({ id, ...FILE, ...wrong })).status).toBe(400)
    expect((await readMembers())[0]?.registrations[0]?.payments).toEqual([])
  })

  it('signale une inscription qui n’existe pas', async () => {
    const { id } = await createMember(admin)
    expect((await save({ id, ...FILE, season: '2020-2021' })).status).toBe(404)
  })
})

describe('suppression', () => {
  it('efface la personne, puis le compte quand il ne suit plus personne', async () => {
    const { id, cookie } = await createConnectedMember(admin)
    const noah = await createMember(admin, { firstName: 'Noah' })
    await remove(id)
    expect((await readMembers()).map(({ firstName }) => firstName)).toEqual(['Noah'])
    expect(await countAccounts()).toBe(1)

    await remove(noah.id)
    expect(await countAccounts()).toBe(0)
    expect((await call(getSpace, 'space', { cookie })).status).toBe(401)
    expect((await remove(noah.id)).status).toBe(404)
  })
})

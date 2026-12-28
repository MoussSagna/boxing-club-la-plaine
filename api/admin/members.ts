import type { PoolClient } from 'pg'
import type { AdminMember, Formula, MembersUpdate, Payment } from '../../src/types/index.js'
import { createAccessLink, requireDatabase } from '../_lib/accounts.js'
import { getToday, readDay } from '../_lib/day.js'
import { getPool, transaction } from '../_lib/db.js'
import { assertSameOrigin, handle, HttpError, json } from '../_lib/http.js'
import { REGISTRATIONS } from '../_lib/members.js'
import { readSeason } from '../_lib/season.js'
import { requireSession } from '../_lib/session.js'

/** Cotisation annuelle en centimes. `null` : tarif jeunes non communiqué, à indiquer par le bureau. */
const AMOUNTS: Record<Formula, number | null> = { bea: 36_000, ba: 36_000, '6-11': null, '12-16': null }

type Database = Pick<PoolClient, 'query'>
type Body = Record<string, unknown> | null

async function listMembers(db: Database): Promise<AdminMember[]> {
  const { rows } = await db.query<AdminMember>(
    `select members.id, first_name as "firstName", last_name as "lastName", accounts.email,
       case when password_hash is not null then 'active'
            when access_links.expires_at > now() then 'pending'
            else 'expired' end as access,
       ${REGISTRATIONS}
     from members
       join accounts on accounts.id = account_id
       left join access_links on access_links.account_id = accounts.id
       left join registrations on registrations.member_id = members.id
     group by members.id, accounts.id, access_links.account_id
     order by last_name, first_name, members.id`,
  )
  return rows
}

const respond = async (token: string | null = null) =>
  json({ members: await listMembers(getPool()), token } satisfies MembersUpdate)

function readName(value: unknown, label: string) {
  const name = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : ''
  if (!name || name.length > 80) throw new HttpError(400, `Indiquez ${label} (80 caractères maximum).`)
  return name
}

function readEmail(value: unknown) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : ''
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'Cette adresse e-mail n’est pas valide.')
  }
  return email
}

function readFormula(value: unknown): Formula {
  if (typeof value !== 'string' || !Object.hasOwn(AMOUNTS, value)) throw new HttpError(400, 'Choisissez une formule.')
  return value as Formula
}

const readPerson = (body: Body) => ({
  firstName: readName(body?.firstName, 'le prénom'),
  lastName: readName(body?.lastName, 'le nom'),
  email: readEmail(body?.email),
})

function readId(value: unknown) {
  if (typeof value !== 'string' || !/^[0-9a-f-]{36}$/.test(value)) throw new HttpError(400, 'Requête invalide.')
  return value
}

/** Verrouille l'adhérent et son compte le temps de la modification. */
async function findMember(db: Database, id: string) {
  const { rows } = await db.query<{ account_id: string; email: string }>(
    `select account_id, email from members join accounts on accounts.id = account_id
     where members.id = $1 for update`,
    [id],
  )
  if (!rows[0]) throw new HttpError(404, 'Cet adhérent n’existe plus. Rechargez la page.')
  return rows[0]
}

/** Compte de cette adresse, créé au besoin. */
async function openAccount(db: Database, email: string) {
  const { rows } = await db.query<{ id: string }>(
    `insert into accounts (email) values ($1)
     on conflict (email) do update set email = excluded.email returning id`,
    [email],
  )
  return rows[0]!.id
}

/** Première connexion : crée un lien, sauf si le compte a un mot de passe ou un lien encore valable. */
async function inviteIfNeeded(db: Database, accountId: string) {
  const { rowCount } = await db.query(
    `select 1 from accounts left join access_links on access_links.account_id = accounts.id
     where accounts.id = $1 and (password_hash is not null or expires_at > now())`,
    [accountId],
  )
  return rowCount ? null : createAccessLink(db, accountId)
}

const deleteEmptyAccount = (db: Database, accountId: string) =>
  db.query('delete from accounts where id = $1 and not exists (select 1 from members where account_id = $1)', [
    accountId,
  ])

/** Une inscription existante garde sa licence, son montant et ses versements. */
const register = (db: Database, memberId: string, season: string, formula: Formula) =>
  db.query(
    `insert into registrations (member_id, season, formula, amount_cents) values ($1, $2, $3, $4)
     on conflict (member_id, season) do update set
       formula = excluded.formula, amount_cents = coalesce(registrations.amount_cents, excluded.amount_cents)`,
    [memberId, season, formula, AMOUNTS[formula]],
  )

async function authorize(request: Request) {
  if (request.method !== 'GET') assertSameOrigin(request)
  requireSession(request)
  requireDatabase()
}

const readBody = async (request: Request) => (await request.json().catch(() => null)) as Body

export const GET = handle(async (request) => {
  await authorize(request)
  return respond()
})

/** Ajoute un adhérent, ou crée un nouveau lien d'accès pour un adhérent existant (`linkFor`). */
export const POST = handle(async (request) => {
  await authorize(request)
  const body = await readBody(request)
  if (body?.linkFor !== undefined) {
    const id = readId(body.linkFor)
    return respond(
      await transaction(async (db) => createAccessLink(db, (await findMember(db, id)).account_id)),
    )
  }

  const { firstName, lastName, email } = readPerson(body)
  const formula = readFormula(body?.formula)
  const season = readSeason(body?.season)
  const token = await transaction(async (db) => {
    const accountId = await openAccount(db, email)
    const known = await db.query(
      'select 1 from members where account_id = $1 and lower(first_name) = lower($2) and lower(last_name) = lower($3)',
      [accountId, firstName, lastName],
    )
    if (known.rowCount) throw new HttpError(409, `${firstName} ${lastName} existe déjà avec cette adresse e-mail.`)
    const { rows } = await db.query<{ id: string }>(
      'insert into members (account_id, first_name, last_name) values ($1, $2, $3) returning id',
      [accountId, firstName, lastName],
    )
    await register(db, rows[0]!.id, season, formula)
    return inviteIfNeeded(db, accountId)
  })
  return respond(token)
})

export const PATCH = handle(async (request) => {
  await authorize(request)
  const body = await readBody(request)
  const id = readId(body?.id)
  const { firstName, lastName, email } = readPerson(body)
  const season = readSeason(body?.season)
  // Vide : la personne n'est pas inscrite pour cette saison, et ne le devient pas.
  const formula = body?.formula === '' ? null : readFormula(body?.formula)

  const token = await transaction(async (db) => {
    const current = await findMember(db, id)
    let created: string | null = null
    if (email !== current.email) {
      // Seule personne du compte et adresse inconnue : c'est une correction, l'accès est conservé.
      const renamed = await db.query(
        `update accounts set email = $2
         where id = $1 and not exists (select 1 from accounts where email = $2)
           and (select count(*) from members where account_id = $1) = 1`,
        [current.account_id, email],
      )
      if (!renamed.rowCount) {
        const accountId = await openAccount(db, email)
        await db.query('update members set account_id = $2 where id = $1', [id, accountId])
        await deleteEmptyAccount(db, current.account_id)
        created = await inviteIfNeeded(db, accountId)
      }
    }
    await db.query('update members set first_name = $2, last_name = $3 where id = $1', [id, firstName, lastName])
    if (formula) await register(db, id, season, formula)
    return created
  })
  return respond(token)
})

const isAmount = (value: unknown, min: number): value is number =>
  Number.isInteger(value) && Number(value) >= min && Number(value) <= 1_000_000

function readPayments(value: unknown): Payment[] {
  if (!Array.isArray(value) || value.length > 50) throw new HttpError(400, 'Requête invalide.')
  return value.map((payment: Body) => {
    const amountCents = payment?.amountCents
    if (!isAmount(amountCents, 1)) throw new HttpError(400, 'Indiquez un versement entre 0,01 et 10 000 €.')
    const paidOn = readDay(payment?.paidOn, 'La date d’un versement n’est pas valide.')
    if (paidOn > getToday()) throw new HttpError(400, 'La date d’un versement ne peut pas être dans le futur.')
    return { amountCents, paidOn }
  })
}

/** Dossier d'une saison : licence, cotisation et versements. */
export const PUT = handle(async (request) => {
  await authorize(request)
  const body = await readBody(request)
  const id = readId(body?.id)
  const season = readSeason(body?.season)
  const { licenceNumber, licenceValidated, amountCents } = body ?? {}
  if (typeof licenceNumber !== 'string' || licenceNumber.trim().length > 40) {
    throw new HttpError(400, 'Ce numéro de licence est trop long.')
  }
  if (typeof licenceValidated !== 'boolean') throw new HttpError(400, 'Requête invalide.')
  if (amountCents !== null && !isAmount(amountCents, 0)) {
    throw new HttpError(400, 'Indiquez un montant entre 0 et 10 000 €.')
  }
  const payments = readPayments(body?.payments)
  if (amountCents !== null && payments.reduce((sum, payment) => sum + payment.amountCents, 0) > amountCents) {
    throw new HttpError(400, 'Les versements dépassent le montant de la cotisation.')
  }
  await transaction(async (db) => {
    const { rowCount } = await db.query(
      `update registrations set licence_number = $3, licence_validated = $4, amount_cents = $5
       where member_id = $1 and season = $2`,
      [id, season, licenceNumber.trim() || null, licenceValidated, amountCents],
    )
    if (!rowCount) throw new HttpError(404, 'Cette inscription n’existe plus. Rechargez la page.')
    await db.query('delete from payments where member_id = $1 and season = $2', [id, season])
    await db.query(
      `insert into payments (member_id, season, amount_cents, paid_on)
       select $1, $2, * from unnest($3::integer[], $4::date[])`,
      [id, season, payments.map((payment) => payment.amountCents), payments.map(({ paidOn }) => paidOn)],
    )
  })
  return respond()
})

/** Supprime la personne et ses inscriptions, puis son compte s'il ne suit plus personne. */
export const DELETE = handle(async (request) => {
  await authorize(request)
  const id = readId(new URL(request.url).searchParams.get('id'))
  await transaction(async (db) => {
    const { account_id } = await findMember(db, id)
    await db.query('delete from members where id = $1', [id])
    await deleteEmptyAccount(db, account_id)
  })
  return respond()
})

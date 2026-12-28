import type { Audience } from '../../src/types/index.js'
import { requireDatabase } from '../_lib/accounts.js'
import { readDay } from '../_lib/day.js'
import { getPool, transaction } from '../_lib/db.js'
import { assertSameOrigin, handle, HttpError, json } from '../_lib/http.js'
import { readPlanning } from '../_lib/planning.js'
import { requireSession } from '../_lib/session.js'

/*
 * Planning du bureau. Chaque requête porte la semaine affichée (`from`, `to`) et reçoit
 * en réponse les changements de cette semaine.
 */

const AUDIENCES: Audience[] = ['bea-ba', 'bea', 'ba', '6-11', '12-16']
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
/** Séance officielle (`monday-1800`) ou cours ajouté (uuid). */
const SESSION = /^[\w-]{1,40}$/
const UUID = /^[0-9a-f-]{36}$/

function authorize(request: Request) {
  if (request.method !== 'GET') assertSameOrigin(request)
  requireSession(request)
  requireDatabase()
  const params = new URL(request.url).searchParams
  return { params, respond: respondWith(readDay(params.get('from')), readDay(params.get('to'))) }
}

const respondWith = (from: string, to: string) => async () => json(await readPlanning(from, to))

const readBody = async (request: Request) =>
  (await request.json().catch(() => null)) as Record<string, unknown> | null

function readSession(value: unknown) {
  if (typeof value !== 'string' || !SESSION.test(value)) throw new HttpError(400, 'Requête invalide.')
  return value
}

export const GET = handle(async (request) => authorize(request).respond())

/** Annule une séance pour un jour. Une nouvelle raison remplace la précédente. */
export const PUT = handle(async (request) => {
  const { respond } = authorize(request)
  const body = await readBody(request)
  const reason = typeof body?.reason === 'string' ? body.reason.trim() : ''
  if (!reason || reason.length > 120) throw new HttpError(400, 'Indiquez la raison (120 caractères maximum).')
  await getPool().query(
    `insert into cancellations (session_id, day, reason) values ($1, $2, $3)
     on conflict (session_id, day) do update set reason = excluded.reason`,
    [readSession(body?.sessionId), readDay(body?.day), reason],
  )
  return respond()
})

/** Ajoute un cours, une fois ou chaque semaine. */
export const POST = handle(async (request) => {
  const { respond } = authorize(request)
  const body = await readBody(request)
  const { start, end, weekly, coachIds } = body ?? {}
  if (typeof start !== 'string' || typeof end !== 'string' || !TIME.test(start) || !TIME.test(end) || end <= start) {
    throw new HttpError(400, 'L’heure de fin doit être après l’heure de début.')
  }
  const audience = AUDIENCES.find((item) => item === body?.audience)
  if (!audience) throw new HttpError(400, 'Choisissez à qui s’adresse le cours.')
  if (
    typeof weekly !== 'boolean' ||
    !Array.isArray(coachIds) ||
    coachIds.length > 10 ||
    !coachIds.every((id) => typeof id === 'string' && SESSION.test(id))
  ) {
    throw new HttpError(400, 'Requête invalide.')
  }
  await getPool().query(
    `insert into courses (first_day, weekly, start_time, end_time, audience, coach_ids)
     values ($1, $2, $3, $4, $5, $6)`,
    [readDay(body?.firstDay), weekly, start, end, audience, coachIds],
  )
  return respond()
})

/** Rétablit une séance annulée (`session` et `day`), ou supprime un cours ajouté (`course`). */
export const DELETE = handle(async (request) => {
  const { params, respond } = authorize(request)
  const course = params.get('course')
  if (course !== null) {
    if (!UUID.test(course)) throw new HttpError(400, 'Requête invalide.')
    await transaction(async (db) => {
      await db.query('delete from cancellations where session_id = $1', [course])
      await db.query('delete from courses where id = $1', [course])
    })
  } else {
    await getPool().query('delete from cancellations where session_id = $1 and day = $2', [
      readSession(params.get('session')),
      readDay(params.get('day')),
    ])
  }
  return respond()
})

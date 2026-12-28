import type { Member } from '../src/types/index.js'
import { requireAccount } from './_lib/accounts.js'
import { getToday, readDay } from './_lib/day.js'
import { getPool } from './_lib/db.js'
import { handle, json } from './_lib/http.js'
import { REGISTRATIONS } from './_lib/members.js'
import { readPlanning } from './_lib/planning.js'

/**
 * Accueil de l'espace adhérent : les personnes du compte, et les changements du planning des deux
 * semaines à venir. Avec `from` et `to`, seulement les changements du planning entre ces deux jours.
 */
export const GET = handle(async (request) => {
  const { id, email } = await requireAccount(request)
  const params = new URL(request.url).searchParams
  if (params.has('from')) return json(await readPlanning(readDay(params.get('from')), readDay(params.get('to'))))

  const today = getToday()
  const [members, changes] = await Promise.all([
    getPool().query<Member>(
      `select members.id, first_name as "firstName", last_name as "lastName",
         ${REGISTRATIONS}
       from members left join registrations on registrations.member_id = members.id
       where account_id = $1
       group by members.id
       order by members.created_at, members.id`,
      [id],
    ),
    readPlanning(today, getToday(13)),
  ])
  return json({ account: { email }, members: members.rows, ...changes })
})

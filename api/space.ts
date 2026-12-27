import type { Cancellation, Member } from '../src/types/index.js'
import { requireAccount } from './_lib/accounts.js'
import { getPool } from './_lib/db.js'
import { handle, json } from './_lib/http.js'

/** Accueil de l'espace adhérent : les personnes du compte, et les cours annulés des deux semaines à venir. */
export const GET = handle(async (request) => {
  const { id, email } = await requireAccount(request)
  const [members, cancellations] = await Promise.all([
    getPool().query<Member>(
      `select members.id, first_name as "firstName", last_name as "lastName",
         coalesce(
           json_agg(json_build_object(
             'season', season, 'formula', formula, 'licenceNumber', licence_number,
             'licenceValidated', licence_validated, 'amountCents', amount_cents, 'paidOn', paid_on
           ) order by season desc) filter (where season is not null),
           '[]'
         ) as registrations
       from members left join registrations on registrations.member_id = members.id
       where account_id = $1
       group by members.id
       order by members.created_at, members.id`,
      [id],
    ),
    getPool().query<Cancellation>(
      `select session_id as "sessionId", day::text, reason from cancellations
       where day between (now() at time zone 'Europe/Paris')::date and (now() at time zone 'Europe/Paris')::date + 13
       order by day, session_id`,
    ),
  ])
  return json({ account: { email }, members: members.rows, cancellations: cancellations.rows })
})

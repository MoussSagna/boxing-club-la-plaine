import type { AddedCourse, Cancellation, PlanningChanges } from '../../src/types/index.js'
import { getPool } from './db.js'

/** Ce qui change le planning officiel entre deux jours inclus : cours annulés et cours ajoutés. */
export async function readPlanning(from: string, to: string): Promise<PlanningChanges> {
  const [cancellations, courses] = await Promise.all([
    getPool().query<Cancellation>(
      `select session_id as "sessionId", day::text, reason from cancellations
       where day between $1 and $2 order by day, session_id`,
      [from, to],
    ),
    getPool().query<AddedCourse>(
      `select id, first_day::text as "firstDay", weekly, start_time as start, end_time as end, audience,
         coach_ids as "coachIds"
       from courses where first_day <= $2 and (weekly or first_day >= $1)
       order by first_day, start_time, id`,
      [from, to],
    ),
  ])
  return { cancellations: cancellations.rows, courses: courses.rows }
}

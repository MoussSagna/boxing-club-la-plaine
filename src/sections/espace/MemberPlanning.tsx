import { useEffect, useState } from 'react'
import { SpaceButton } from '@/components/SpaceButton'
import { WeekBar } from '@/components/WeekBar'
import { WeekCalendar } from '@/components/WeekCalendar'
import { scheduleDays } from '@/data/schedule'
import { getPlanning } from '@/lib/account-api'
import { addDays, filterSessions, getClubNow, getDatedSessions, getMonday } from '@/lib/calendar'
import { getCurrentSeason } from '@/lib/documents'
import { getFormulas } from '@/lib/members'
import { CancelledCourses } from '@/sections/espace/CancelledCourses'
import type { MemberSpace, PlanningChanges } from '@/types'

type MemberPlanningProps = {
  space: MemberSpace
  /** Une session expirée est traitée ici ; renvoie le message à afficher pour les autres erreurs. */
  onError: (error: Error) => string
}

type Week = { monday: string; changes?: PlanningChanges; error?: string }

/** Planning de la semaine, avec les cours annulés ou ajoutés par le club. */
export function MemberPlanning({ space, onError }: MemberPlanningProps) {
  const { day: today } = getClubNow()
  const formulas = getFormulas(space.members, getCurrentSeason())
  const [monday, setMonday] = useState(() => getMonday(today))
  const [mine, setMine] = useState(formulas.length > 0)
  const [week, setWeek] = useState<Week | null>(null)
  const [attempt, setAttempt] = useState(0)

  // Une réponse tardive ne remplace pas la semaine affichée depuis.
  useEffect(() => {
    let current = true
    getPlanning(monday, addDays(monday, 6)).then(
      (changes) => current && setWeek({ monday, changes }),
      (error: Error) => current && setWeek({ monday, error: onError(error) }),
    )
    return () => {
      current = false
    }
  }, [monday, attempt, onError])

  const { changes, error } = week?.monday === monday ? week : {}
  const sessions = changes
    ? filterSessions(getDatedSessions(scheduleDays, changes, monday, 7), mine ? formulas : [])
    : []
  const cancelled = sessions.filter((session) => session.cancelled !== undefined)

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="display text-4xl leading-[1.25]">Mon planning</h1>
          <p className="text-muted-foreground">Les cours annulés sont barrés.</p>
        </div>
        {formulas.length > 0 && (
          <div role="group" aria-label="Cours affichés" className="flex gap-2.5">
            <SpaceButton variant={mine ? 'primary' : 'secondary'} aria-pressed={mine} onClick={() => setMine(true)}>
              Mes cours
            </SpaceButton>
            <SpaceButton variant={mine ? 'secondary' : 'primary'} aria-pressed={!mine} onClick={() => setMine(false)}>
              Tous les cours
            </SpaceButton>
          </div>
        )}
      </div>

      {cancelled.length > 0 && (
        <div className="mb-3.5">
          <CancelledCourses sessions={cancelled} />
        </div>
      )}

      <div data-theme="cream" className="rounded-card p-4.5">
        <WeekBar monday={monday} today={today} onChange={setMonday} />
        {changes ? (
          <WeekCalendar monday={monday} today={today} sessions={sessions} />
        ) : error ? (
          <div role="alert" className="flex flex-col items-start gap-4">
            <p>{error}</p>
            <SpaceButton
              variant="secondary"
              onClick={() => {
                setWeek(null)
                setAttempt(attempt + 1)
              }}
            >
              Réessayer
            </SpaceButton>
          </div>
        ) : (
          <p>Chargement du planning…</p>
        )}
      </div>
    </>
  )
}

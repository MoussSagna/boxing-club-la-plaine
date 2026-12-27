import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { SpaceButton } from '@/components/SpaceButton'
import { IconButton } from '@/components/ui/icon-button'
import { WeekCalendar } from '@/components/WeekCalendar'
import { scheduleDays } from '@/data/schedule'
import { useAdminAction } from '@/hooks/useAdminAction'
import {
  addCourse,
  cancelSession,
  deleteCourse,
  getPlanning,
  restoreSession,
  type Period,
} from '@/lib/admin-api'
import {
  addDays,
  describeSession,
  formatDay,
  getClubNow,
  getDatedSessions,
  getMonday,
  type DatedSession,
} from '@/lib/calendar'
import { ActionMessage } from '@/sections/admin/ActionMessage'
import { CourseForm } from '@/sections/admin/planning/CourseForm'
import { SessionForm } from '@/sections/admin/planning/SessionForm'
import type { PlanningChanges } from '@/types'

const getPeriod = (monday: string): Period => ({ from: monday, to: addDays(monday, 6) })

/** Cours du planning officiel, annulations et cours ajoutés, semaine par semaine. */
export function PlanningSection({ onExpired }: { onExpired: (notice: string) => void }) {
  const { day: today } = getClubNow()
  const [monday, setMonday] = useState(() => getMonday(today))
  const [loaded, setLoaded] = useState<{ monday: string; changes: PlanningChanges } | null>(null)
  const [open, setOpen] = useState<DatedSession | 'new' | null>(null)
  const { pending, message, setMessage, settle, execute } = useAdminAction(onExpired)

  // Une réponse tardive ne remplace pas la semaine affichée depuis.
  useEffect(() => {
    let current = true
    void settle(getPlanning(getPeriod(monday))).then((changes) => {
      if (changes && current) setLoaded({ monday, changes })
    })
    return () => {
      current = false
    }
  }, [monday, settle])

  const changes = loaded?.monday === monday ? loaded.changes : null

  function show(next: string) {
    setMonday(next)
    setOpen(null)
    setMessage(null)
  }

  function select(next: DatedSession | 'new') {
    setOpen(next)
    setMessage(null)
  }

  async function run(action: (period: Period) => Promise<PlanningChanges>, success?: string) {
    const update = await execute(() => action(getPeriod(monday)), success)
    if (!update) return
    setLoaded({ monday, changes: update })
    setOpen(null)
  }

  const day = { day: 'numeric', month: 'long' } as const

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="display text-4xl leading-[1.25]">Planning</h1>
          <p className="text-muted-foreground">Choisissez un cours pour l’annuler ou le rétablir.</p>
        </div>
        <SpaceButton disabled={pending || !changes} onClick={() => select('new')}>
          Ajouter un cours
        </SpaceButton>
      </div>

      <ActionMessage message={message} />

      {open === 'new' && (
        <CourseForm
          defaultDay={monday > today ? monday : today}
          pending={pending}
          onSubmit={(course) =>
            void run(
              (period) => addCourse(period, course),
              `Cours ajouté ${course.weekly ? `chaque ${formatDay(course.firstDay, { weekday: 'long' })} à partir du` : 'le'} ${formatDay(course.firstDay, day)}.`,
            )
          }
          onCancel={() => setOpen(null)}
        />
      )}
      {open && open !== 'new' && (
        <SessionForm
          key={`${open.date}-${open.id}`}
          session={open}
          pending={pending}
          onCancelSession={(reason) =>
            void run(
              (period) => cancelSession(period, { sessionId: open.id, day: open.date, reason }),
              `${describeSession(open)} : cours annulé.`,
            )
          }
          onRestore={() =>
            void run(
              (period) => restoreSession(period, open.id, open.date),
              `${describeSession(open)} : cours rétabli.`,
            )
          }
          onDelete={() => void run((period) => deleteCourse(period, open.id), 'Cours ajouté supprimé.')}
          onClose={() => setOpen(null)}
        />
      )}

      <div data-theme="cream" className="rounded-card p-4.5">
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <IconButton aria-label="Semaine précédente" className="rounded-control" onClick={() => show(addDays(monday, -7))}>
            <ChevronLeft aria-hidden />
          </IconButton>
          <IconButton aria-label="Semaine suivante" className="rounded-control" onClick={() => show(addDays(monday, 7))}>
            <ChevronRight aria-hidden />
          </IconButton>
          <p role="status" className="ml-1 font-semibold">
            Du {formatDay(monday, day)} au {formatDay(addDays(monday, 6), { ...day, year: 'numeric' })}
          </p>
          {monday !== getMonday(today) && (
            <button
              type="button"
              onClick={() => show(getMonday(today))}
              className="ml-auto min-h-11 cursor-pointer text-sm font-semibold underline underline-offset-4"
            >
              Cette semaine
            </button>
          )}
        </div>
        {changes ? (
          <WeekCalendar
            monday={monday}
            today={today}
            sessions={getDatedSessions(scheduleDays, changes, monday, 7)}
            onSelect={select}
          />
        ) : message?.kind === 'error' ? (
          <SpaceButton variant="secondary" disabled={pending} onClick={() => void run(getPlanning)}>
            Réessayer
          </SpaceButton>
        ) : (
          <p>Chargement du planning…</p>
        )}
      </div>
    </>
  )
}

import { formatTime } from '@/lib/schedule'
import type { AddedCourse, Audience, Formula, PlanningChanges, ScheduleDay, TrainingSession } from '@/types'

/*
 * Séances datées, à l'heure du club (Paris) quel que soit le fuseau du téléphone.
 * Un jour est un texte AAAA-MM-JJ ; les calculs passent par UTC pour éviter les changements d'heure.
 */

export const FORMULAS: Record<Formula, string> = {
  bea: 'Loisir, BEA',
  ba: 'Compétiteur, BA',
  '6-11': '6/11 ans',
  '12-16': '12/16 ans',
}

/** Heure de Paris : `{ day: '2026-12-28', time: '18:05' }`. */
export function getClubNow(date = new Date()) {
  const [day = '', time = ''] = date.toLocaleString('sv-SE', { timeZone: 'Europe/Paris' }).split(' ')
  return { day, time: time.slice(0, 5) }
}

const toDate = (day: string) => new Date(`${day}T00:00:00Z`)

export function addDays(day: string, count: number) {
  const date = toDate(day)
  date.setUTCDate(date.getUTCDate() + count)
  return date.toISOString().slice(0, 10)
}

/** `formatDay('2027-01-01', { day: 'numeric', month: 'long' })` → « 1er janvier ». */
export function formatDay(day: string, options: Intl.DateTimeFormatOptions) {
  const text = new Intl.DateTimeFormat('fr-FR', { ...options, timeZone: 'UTC' }).format(toDate(day))
  return text.replace(/(^|\s)1(?=\s\p{L})/u, '$11er')
}

const isFor = (session: Pick<TrainingSession, 'ageRange' | 'disciplines'>, formula: Formula) =>
  formula === 'bea' || formula === 'ba'
    ? session.disciplines.includes(formula.toUpperCase())
    : session.ageRange === FORMULAS[formula]

export const getAudience = ({ ageRange, disciplines }: Pick<TrainingSession, 'ageRange' | 'disciplines'>) =>
  ageRange ?? disciplines.join(' et ')

export const AUDIENCES: Record<Audience, string> = {
  'bea-ba': 'BEA et BA',
  bea: 'BEA',
  ba: 'BA',
  '6-11': '6/11 ans',
  '12-16': '12/16 ans',
}

export type DatedSession = Omit<TrainingSession, 'day'> & {
  date: string
  /** Cours ajouté par le bureau : il peut être supprimé, pas seulement annulé. */
  added?: AddedCourse
  /** Raison donnée par le club, si le cours est annulé. */
  cancelled?: string
}

/** « jeudi 31 décembre, 18h, BEA et BA » */
export const describeSession = (session: DatedSession) =>
  `${formatDay(session.date, { weekday: 'long', day: 'numeric', month: 'long' })}, ${formatTime(session.start)}, ${getAudience(session)}`

// Le planning commence le lundi, getUTCDay() le dimanche.
const getWeekday = (day: string) => (toDate(day).getUTCDay() + 6) % 7

/** Lundi de la semaine de ce jour. */
export const getMonday = (day: string) => addDays(day, -getWeekday(day))

function toSession(course: AddedCourse): Omit<DatedSession, 'date'> {
  const { id, start, end, audience, coachIds } = course
  const young = audience === '6-11' || audience === '12-16'
  return {
    id,
    start,
    end,
    coachIds,
    added: course,
    disciplines: young ? [] : audience.toUpperCase().split('-'),
    ...(young && { ageRange: AUDIENCES[audience] }),
  }
}

const isOn = ({ firstDay, weekly }: AddedCourse, date: string) =>
  date === firstDay || (weekly && date > firstDay && getWeekday(date) === getWeekday(firstDay))

/** Séances datées à partir de `from` : planning officiel et cours ajoutés, dans l'ordre. */
export function getDatedSessions(
  days: ScheduleDay[],
  { cancellations, courses }: PlanningChanges,
  from: string,
  count: number,
): DatedSession[] {
  return Array.from({ length: count }, (_, offset) => addDays(from, offset)).flatMap((date) =>
    [
      ...(days[getWeekday(date)]?.sessions ?? []),
      ...courses.filter((course) => isOn(course, date)).map(toSession),
    ]
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((session) => ({
        ...session,
        date,
        cancelled: cancellations.find((item) => item.sessionId === session.id && item.day === date)?.reason,
      })),
  )
}

/** Garde les séances de ces formules. Liste vide : toutes les séances. */
export const filterSessions = (sessions: DatedSession[], formulas: Formula[]) =>
  formulas.length === 0
    ? sessions
    : sessions.filter((session) => formulas.some((formula) => isFor(session, formula)))

type UpcomingOptions = {
  days: ScheduleDay[]
  changes: PlanningChanges
  /** Formules concernées. Liste vide : tous les cours. */
  formulas: Formula[]
  now: ReturnType<typeof getClubNow>
}

/** Séances des quatorze prochains jours, sans celles qui sont terminées. */
export const getUpcomingSessions = ({ days, changes, formulas, now }: UpcomingOptions) =>
  filterSessions(getDatedSessions(days, changes, now.day, 14), formulas).filter(
    (session) => session.date > now.day || session.end > now.time,
  )

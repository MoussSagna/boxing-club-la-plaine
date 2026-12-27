import type { Cancellation, Formula, ScheduleDay, TrainingSession } from '@/types'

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

const isFor = (session: TrainingSession, formula: Formula) =>
  formula === 'bea' || formula === 'ba'
    ? session.disciplines.includes(formula.toUpperCase())
    : session.ageRange === FORMULAS[formula]

export const getAudience = ({ ageRange, disciplines }: TrainingSession) =>
  ageRange ?? disciplines.join(' et ')

export type DatedSession = TrainingSession & {
  date: string
  /** Raison donnée par le club, si le cours est annulé. */
  cancelled?: string
}

type UpcomingOptions = {
  days: ScheduleDay[]
  cancellations: Cancellation[]
  /** Formules concernées. Liste vide : tous les cours. */
  formulas: Formula[]
  now: ReturnType<typeof getClubNow>
}

/** Séances des quatorze prochains jours, dans l'ordre, sans celles qui sont terminées. */
export function getUpcomingSessions({ days, cancellations, formulas, now }: UpcomingOptions): DatedSession[] {
  return Array.from({ length: 14 }, (_, offset) => addDays(now.day, offset)).flatMap((date) => {
    // Le planning commence le lundi, getUTCDay() le dimanche.
    const sessions = days[(toDate(date).getUTCDay() + 6) % 7]?.sessions ?? []
    return sessions
      .filter((session) => date > now.day || session.end > now.time)
      .filter((session) => formulas.length === 0 || formulas.some((formula) => isFor(session, formula)))
      .map((session) => ({
        ...session,
        date,
        cancelled: cancellations.find((item) => item.sessionId === session.id && item.day === date)?.reason,
      }))
  })
}

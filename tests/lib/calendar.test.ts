import { describe, expect, it } from 'vitest'
import { scheduleDays } from '@/data/schedule'
import {
  addDays,
  describeSession,
  filterSessions,
  formatDay,
  getClubNow,
  getDatedSessions,
  getMonday,
  getUpcomingSessions,
} from '@/lib/calendar'
import type { AddedCourse, PlanningChanges } from '@/types'

const NONE: PlanningChanges = { cancellations: [], courses: [] }
const MONDAY = '2026-12-28'
const COURSE: AddedCourse = {
  id: 'ajout',
  firstDay: '2026-12-29',
  weekly: true,
  start: '08:00',
  end: '09:00',
  audience: '12-16',
  coachIds: [],
}

const getWeek = (changes: PlanningChanges = NONE, monday = MONDAY) => getDatedSessions(scheduleDays, changes, monday, 7)

describe('dates', () => {
  it('donne l’heure de Paris, en hiver comme en été', () => {
    expect(getClubNow(new Date('2026-12-27T23:30:00Z'))).toEqual({ day: '2026-12-28', time: '00:30' })
    expect(getClubNow(new Date('2026-07-01T21:59:00Z'))).toEqual({ day: '2026-07-01', time: '23:59' })
  })

  it('passe les fins de mois, d’année et le changement d’heure', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29')
  })

  it('commence la semaine le lundi', () => {
    expect(getMonday(MONDAY)).toBe(MONDAY)
    expect(getMonday('2027-01-03')).toBe(MONDAY)
  })

  it('écrit « 1er » pour le premier du mois seulement', () => {
    expect(formatDay('2027-01-01', { day: 'numeric', month: 'long' })).toBe('1er janvier')
    expect(formatDay('2027-01-11', { day: 'numeric', month: 'long' })).toBe('11 janvier')
  })
})

describe('séances de la semaine', () => {
  it('reprend tout le planning officiel, au bon jour', () => {
    const sessions = getWeek()
    expect(sessions).toHaveLength(scheduleDays.flatMap((day) => day.sessions).length)
    expect(sessions.find(({ id }) => id === 'thursday-1800')?.date).toBe('2026-12-31')
  })

  it('annule la séance de ce jour, pas celle de la semaine suivante', () => {
    const changes = { ...NONE, cancellations: [{ sessionId: 'thursday-1800', day: '2026-12-31', reason: 'Réveillon' }] }
    const cancelled = getWeek(changes).filter((session) => session.cancelled !== undefined)
    expect(cancelled.map(describeSession)).toEqual(['jeudi 31 décembre, 18h, BEA et BA'])
    expect(getWeek(changes, '2027-01-04').every((session) => session.cancelled === undefined)).toBe(true)
  })

  it('ajoute un cours à sa place dans la journée', () => {
    const daily = getWeek({ ...NONE, courses: [COURSE] }).filter(({ date }) => date === COURSE.firstDay)
    expect(daily.map(({ id }) => id)).toEqual(['ajout', 'tuesday-1800'])
  })

  it('répète un cours hebdomadaire, jamais avant son premier jour', () => {
    const has = (course: AddedCourse, monday: string) =>
      getWeek({ ...NONE, courses: [course] }, monday).some(({ id }) => id === 'ajout')
    expect(has(COURSE, '2027-01-04')).toBe(true)
    expect(has(COURSE, '2026-12-21')).toBe(false)
    expect(has({ ...COURSE, weekly: false }, '2027-01-04')).toBe(false)
  })
})

describe('séances d’un adhérent', () => {
  it('ne garde que celles de ses formules', () => {
    const sessions = getWeek({ ...NONE, courses: [COURSE] })
    expect(filterSessions(sessions, ['12-16']).every(({ ageRange }) => ageRange === '12/16 ans')).toBe(true)
    expect(filterSessions(sessions, ['12-16']).map(({ id }) => id)).toContain('ajout')
    expect(filterSessions(sessions, ['bea']).every(({ disciplines }) => disciplines.includes('BEA'))).toBe(true)
    expect(filterSessions(sessions, [])).toEqual(sessions)
  })

  it('retire un cours du jour une fois terminé, pas avant', () => {
    const isListed = (time: string) =>
      getUpcomingSessions({ days: scheduleDays, changes: NONE, formulas: [], now: { day: '2026-12-31', time } }).some(
        ({ date }) => date === '2026-12-31',
      )
    expect(isListed('19:29')).toBe(true)
    expect(isListed('19:30')).toBe(false)
  })
})

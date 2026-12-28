import { HttpError } from './http.js'

/** Jour réel au format AAAA-MM-JJ. Un jour impossible (31 février) est refusé. */
export function readDay(value: unknown, message = 'Cette date n’est pas valide.'): string {
  const day = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00Z`) : null
  if (!day || Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== value) {
    throw new HttpError(400, message)
  }
  return value
}

/** Aujourd'hui à l'heure du club, ou `offset` jours plus tard. */
export function getToday(offset = 0) {
  const date = new Date(new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }))
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}

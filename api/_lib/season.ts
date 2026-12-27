import { HttpError } from './http.js'

/** Saison au format `2026-2027`. */
export function readSeason(value: unknown): string {
  const match = typeof value === 'string' ? /^(\d{4})-(\d{4})$/.exec(value) : null
  if (!match || Number(match[2]) !== Number(match[1]) + 1) throw new HttpError(400, 'Saison invalide.')
  return match[0]
}

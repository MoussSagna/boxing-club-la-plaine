import { beforeEach, vi } from 'vitest'

/*
 * Aucun test ne sort de l'ordinateur : `pg` vise un Postgres en mémoire (PGlite, avec les vraies
 * migrations), et l'espace Vercel Blob devient un simple tableau.
 */
vi.mock('pg', async () => {
  const { Pool } = await import('./postgres')
  return { default: { Pool } }
})
vi.mock('@vercel/blob', () => import('./blob'))

beforeEach(async () => {
  const [{ clearDatabase }, { files }] = await Promise.all([import('./postgres'), import('./blob')])
  await clearDatabase()
  files.clear()
})

import { attachDatabasePool } from '@vercel/functions'
import pg from 'pg'

/*
 * Base Postgres (Neon), désignée par DATABASE_URL : la branche Neon `production` pour le site en
 * ligne, la branche `dev` pour les essais. Sans cette variable, la liste des documents reste dans
 * `index.json` (voir storage.ts).
 */

let pool: pg.Pool | undefined

export const hasDatabase = () => Boolean(process.env.DATABASE_URL)

export function getPool(): pg.Pool {
  if (!pool) {
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5, connectionTimeoutMillis: 10_000 })
    // Une connexion inactive coupée par la base ne doit pas arrêter la fonction.
    pool.on('error', (error) => console.error('Connexion Postgres perdue :', error.message))
    // Ferme les connexions inactives avant que Vercel ne suspende la fonction.
    if (process.env.VERCEL) attachDatabasePool(pool)
  }
  return pool
}

/** Exécute `work` dans une transaction : tout est enregistré, ou rien. */
export async function transaction<T>(work: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect()
  let failure: Error | undefined
  try {
    await client.query('begin')
    const result = await work(client)
    await client.query('commit')
    return result
  } catch (error) {
    await client.query('rollback').catch((cause: Error) => {
      failure = cause
    })
    throw error
  } finally {
    // Une connexion qui n'a pas pu annuler sa transaction n'est pas réutilisée.
    client.release(failure)
  }
}

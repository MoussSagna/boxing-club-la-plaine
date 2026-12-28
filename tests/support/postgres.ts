import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { PGlite } from '@electric-sql/pglite'

const MIGRATIONS = join(process.cwd(), 'db/migrations')

let opening: Promise<PGlite> | undefined

/** Démarre au premier usage : les tests sans base n'attendent pas. */
const open = () =>
  (opening ??= (async () => {
    const { PGlite } = await import('@electric-sql/pglite')
    const db = new PGlite()
    for (const name of (await readdir(MIGRATIONS)).sort()) {
      await db.exec(await readFile(join(MIGRATIONS, name), 'utf8'))
    }
    return db
  })())

/** Raccourci pour préparer ou vérifier des données. */
export async function sql<T>(text: string, values: unknown[] = []): Promise<T[]> {
  return (await (await open()).query<T>(text, values)).rows
}

export async function clearDatabase() {
  if (!opening) return
  const tables = await sql<{ name: string }>(
    `select quote_ident(tablename) as name from pg_tables where schemaname = 'public'`,
  )
  await sql(`truncate ${tables.map(({ name }) => name).join(', ')} cascade`)
}

async function query(text: string, values: unknown[] = []) {
  const { rows, affectedRows } = await (await open()).query(text, values)
  return { rows, rowCount: rows.length || affectedRows || 0 }
}

// PGlite n'a qu'une connexion : chacun attend son tour, une transaction entière comptant pour un.
let queue = Promise.resolve()

async function acquire() {
  let release = () => {}
  const previous = queue
  queue = new Promise((resolve) => (release = resolve))
  await previous
  return release
}

/** La partie de `pg.Pool` utilisée par `api/_lib/db.ts`. */
export class Pool {
  on() {
    return this
  }

  async connect() {
    return { query, release: await acquire() }
  }

  async query(text: string, values?: unknown[]) {
    const release = await acquire()
    try {
      return await query(text, values)
    } finally {
      release()
    }
  }
}

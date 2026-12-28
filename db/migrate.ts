import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { loadEnvFile } from 'node:process'
import pg from 'pg'

/*
 * `npm run db:migrate` : applique les fichiers de db/migrations/ qui ne l'ont pas encore été,
 * dans l'ordre de leur nom. Chacun passe en entier, ou pas du tout.
 * La base visée est celle de `.env.local`, sauf si la variable est déjà définie.
 */

try {
  loadEnvFile('.env.local')
} catch {
  // Pas de fichier : les variables viennent de l'environnement.
}

// Connexion directe : le verrou ci-dessous appartient à une session, que le pooler ne garantit pas.
const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
if (!connectionString) throw new Error('DATABASE_URL_UNPOOLED ou DATABASE_URL est nécessaire.')

const FOLDER = join(import.meta.dirname, 'migrations')
const client = new pg.Client({ connectionString })
await client.connect()
try {
  await client.query(`select pg_advisory_lock(hashtext('migrations'))`)
  await client.query(
    'create table if not exists migrations (name text primary key, applied_at timestamptz not null default now())',
  )
  const { rows } = await client.query<{ name: string }>('select name from migrations')
  const applied = new Set(rows.map(({ name }) => name))
  const pending = (await readdir(FOLDER)).filter((name) => name.endsWith('.sql') && !applied.has(name)).sort()

  for (const name of pending) {
    const sql = await readFile(join(FOLDER, name), 'utf8')
    await client.query('begin')
    try {
      await client.query(sql)
      await client.query('insert into migrations (name) values ($1)', [name])
      await client.query('commit')
    } catch (error) {
      await client.query('rollback')
      throw error
    }
    console.log(`Appliquée : ${name}`)
  }
  if (!pending.length) console.log('Base déjà à jour.')
} finally {
  await client.end()
}

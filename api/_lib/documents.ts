import type { PoolClient } from 'pg'
import type { ClubDocument } from '../../src/types/index.js'
import { getPool, hasDatabase, transaction } from './db.js'
import { readIndex, updateIndex } from './storage.js'

/*
 * Liste des documents modifiés ou ajoutés par le bureau : table `documents` si une base est
 * configurée, sinon `index.json` dans le stockage.
 *
 * Au passage à la base, la liste d'`index.json` reste lue jusqu'au premier enregistrement, qui la
 * reprend en entier dans la table. `index.json` n'est ensuite plus utilisé.
 */

const IMPORT = 'index.json'

type Row = {
  id: string
  title: string
  space: ClubDocument['space']
  category: ClubDocument['category']
  season: string | null
  href: string | null
  legacy: boolean
  hidden: boolean
  file_pathname: string | null
  file_name: string
  file_size: number
  file_uploaded_at: Date
}

const toDocument = (row: Row): ClubDocument => ({
  id: row.id,
  title: row.title,
  space: row.space,
  category: row.category,
  season: row.season,
  href: row.href,
  legacy: row.legacy,
  hidden: row.hidden,
  file: row.file_pathname
    ? {
        pathname: row.file_pathname,
        name: row.file_name,
        size: row.file_size,
        uploadedAt: row.file_uploaded_at.toISOString(),
      }
    : null,
})

type Database = Pick<PoolClient, 'query'>

const isImported = async (db: Database) =>
  (await db.query('select 1 from imports where name = $1', [IMPORT])).rowCount === 1

const readRows = async (db: Database) =>
  (await db.query<Row>('select * from documents order by position')).rows.map(toDocument)

/** `fresh` : lit la dernière version enregistrée, sans passer par le cache du stockage. */
export async function readDocuments({ fresh }: { fresh: boolean }): Promise<ClubDocument[]> {
  if (hasDatabase() && (await isImported(getPool()))) return readRows(getPool())
  return (await readIndex({ fresh })).documents
}

/** Modifie la liste. Deux modifications simultanées passent l'une après l'autre. */
export async function updateDocuments(
  change: (documents: ClubDocument[]) => ClubDocument[],
): Promise<ClubDocument[]> {
  if (!hasDatabase()) return updateIndex(change)

  return transaction(async (db) => {
    await db.query(`select pg_advisory_xact_lock(hashtext('documents'))`)
    const imported = await isImported(db)
    const next = change(imported ? await readRows(db) : (await readIndex({ fresh: true })).documents)

    await db.query('delete from documents where id <> all($1::text[])', [next.map(({ id }) => id)])
    for (const [position, { file, ...document }] of next.entries()) {
      await db.query(
        `insert into documents (id, position, title, space, category, season, href, legacy, hidden,
           file_pathname, file_name, file_size, file_uploaded_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         on conflict (id) do update set
           position = excluded.position, title = excluded.title, space = excluded.space,
           category = excluded.category, season = excluded.season, href = excluded.href,
           legacy = excluded.legacy, hidden = excluded.hidden,
           file_pathname = excluded.file_pathname, file_name = excluded.file_name,
           file_size = excluded.file_size, file_uploaded_at = excluded.file_uploaded_at,
           updated_at = now()`,
        [
          document.id, position, document.title, document.space, document.category, document.season,
          document.href, document.legacy ?? false, document.hidden,
          file?.pathname ?? null, file?.name ?? null, file?.size ?? null, file?.uploadedAt ?? null,
        ],
      )
    }
    if (!imported) await db.query('insert into imports (name) values ($1)', [IMPORT])
    return next
  })
}

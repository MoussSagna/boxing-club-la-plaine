import type { Post } from '../../src/types/index.js'
import { getPool } from './db.js'
import { HttpError } from './http.js'
import { openFile } from './storage.js'

type Row = Omit<Post, 'photo'> & { pathname: string | null }

const UUID = /^[0-9a-f-]{36}$/

export function readId(value: unknown) {
  if (typeof value !== 'string' || !UUID.test(value)) throw new HttpError(400, 'Requête invalide.')
  return value
}

/** Les photos passent par `endpoint` : le nom du fichier y sert de version, pour le cache du navigateur. */
export async function readPosts(endpoint: string, { drafts }: { drafts: boolean }): Promise<Post[]> {
  const { rows } = await getPool().query<Row>(
    `select id, title, body, published, photo_pathname as pathname,
       to_char(published_at at time zone 'Europe/Paris', 'YYYY-MM-DD') as day
     from posts where published or $1
     order by published desc, case when published then published_at else updated_at end desc
     limit $2`,
    [drafts, drafts ? 500 : 50],
  )
  return rows.map(({ pathname, ...post }) => ({
    ...post,
    photo: pathname && `/api/${endpoint}?photo=${post.id}&v=${/([^/]+)\.jpg$/.exec(pathname)?.[1]}`,
  }))
}

/** Photo d'une actualité. Celle d'un brouillon n'existe que pour le bureau (`drafts`). */
export async function photoResponse(id: string, { drafts }: { drafts: boolean }) {
  const { rows } = await getPool().query<{ pathname: string | null }>(
    'select photo_pathname as pathname from posts where id = $1 and (published or $2)',
    [readId(id), drafts],
  )
  const pathname = rows[0]?.pathname
  const body = pathname && (await openFile(pathname))
  if (!body) throw new HttpError(404, 'Photo introuvable.')
  return new Response(body, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': drafts ? 'private, no-store' : 'public, max-age=300, s-maxage=60',
    },
  })
}

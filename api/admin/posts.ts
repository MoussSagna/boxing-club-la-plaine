import { randomUUID } from 'node:crypto'
import { requireDatabase } from '../_lib/accounts.js'
import { getPool, transaction } from '../_lib/db.js'
import { assertSameOrigin, handle, HttpError, json } from '../_lib/http.js'
import { photoResponse, readId, readPosts } from '../_lib/posts.js'
import { requireSession } from '../_lib/session.js'
import { deleteFile, saveFile } from '../_lib/storage.js'

/* Actualités du club : brouillons et articles publiés. Chaque action renvoie la liste à jour. */

/** Limite d'une requête sur Vercel : 4,5 Mo, formulaire compris. */
const MAX_PHOTO = 4 * 1024 * 1024
const GONE = 'Cette actualité n’existe plus. Rechargez la page.'

function authorize(request: Request) {
  if (request.method !== 'GET') assertSameOrigin(request)
  requireSession(request)
  requireDatabase()
  return new URL(request.url).searchParams
}

const respond = async () => json(await readPosts('admin/posts', { drafts: true }))

/** La page réduit la photo et la convertit en JPEG avant l'envoi (src/lib/photo.ts). */
async function readPhoto(value: FormDataEntryValue | null) {
  if (!(value instanceof File) || value.size === 0) return null
  if (value.size > MAX_PHOTO) throw new HttpError(413, 'Cette photo dépasse 4 Mo.')
  const content = new Uint8Array(await value.arrayBuffer())
  if (content[0] !== 0xff || content[1] !== 0xd8 || content[2] !== 0xff) {
    throw new HttpError(400, 'Cette photo n’est pas une image JPEG.')
  }
  return content
}

function assertPublishable(body: string) {
  if (!body) throw new HttpError(400, 'Écrivez le texte avant de publier.')
}

export const GET = handle(async (request) => {
  const photo = authorize(request).get('photo')
  return photo === null ? respond() : photoResponse(photo, { drafts: true })
})

/** Crée une actualité, ou en modifie une (`id`). Sans nouvelle photo, l'ancienne reste, sauf `removePhoto`. */
export const POST = handle(async (request) => {
  authorize(request)
  const form = await request.formData().catch(() => {
    throw new HttpError(400, 'Envoi incomplet. Réessayez.')
  })
  const read = (name: string) => String(form.get(name) ?? '').replace(/\r\n/g, '\n').trim()
  const title = read('title')
  const body = read('body')
  const published = read('published') === 'true'
  if (!title || title.length > 120) throw new HttpError(400, 'Donnez un titre (120 caractères maximum).')
  if (body.length > 10_000) throw new HttpError(400, 'Ce texte est trop long (10 000 caractères maximum).')
  if (published) assertPublishable(body)
  const existing = form.has('id') ? readId(form.get('id')) : null
  const id = existing ?? randomUUID()

  const photo = await readPhoto(form.get('photo'))
  const pathname = photo && (await saveFile(id, photo, 'photo'))
  let unused: string | null = null
  try {
    await transaction(async (db) => {
      if (!existing) {
        await db.query('insert into posts (id, title, body) values ($1, $2, $3)', [id, title, body])
      }
      const { rows } = await db.query<{ pathname: string | null }>(
        'select photo_pathname as pathname from posts where id = $1 for update',
        [id],
      )
      if (!rows[0]) throw new HttpError(404, GONE)
      const previous = rows[0].pathname
      const next = pathname ?? (read('removePhoto') ? null : previous)
      if (previous !== next) unused = previous
      await db.query(
        `update posts set title = $2, body = $3, photo_pathname = $4, published = $5, updated_at = now(),
           published_at = case when $5 then coalesce(published_at, now()) else published_at end
         where id = $1`,
        [id, title, body, next, published],
      )
    })
  } catch (error) {
    if (pathname) await deleteFile(pathname)
    throw error
  }
  if (unused) await deleteFile(unused)
  return respond()
})

/** Publie une actualité, ou la retire du site (elle redevient un brouillon). */
export const PATCH = handle(async (request) => {
  authorize(request)
  const input = (await request.json().catch(() => null)) as { id?: unknown; published?: unknown } | null
  const id = readId(input?.id)
  const published = input?.published
  if (typeof published !== 'boolean') throw new HttpError(400, 'Requête invalide.')
  await transaction(async (db) => {
    const { rows } = await db.query<{ body: string }>('select body from posts where id = $1 for update', [id])
    if (!rows[0]) throw new HttpError(404, GONE)
    if (published) assertPublishable(rows[0].body)
    await db.query(
      `update posts set published = $2, updated_at = now(),
         published_at = case when $2 then coalesce(published_at, now()) else published_at end
       where id = $1`,
      [id, published],
    )
  })
  return respond()
})

/** Supprime une actualité et sa photo. */
export const DELETE = handle(async (request) => {
  const id = readId(authorize(request).get('id'))
  const { rows } = await getPool().query<{ pathname: string | null }>(
    'delete from posts where id = $1 returning photo_pathname as pathname',
    [id],
  )
  if (rows[0]?.pathname) await deleteFile(rows[0].pathname)
  return respond()
})
